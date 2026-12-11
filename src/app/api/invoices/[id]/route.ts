import { NextResponse } from "next/server";
import { requirePermission, isNextResponse } from "@/lib/auth-permissions";
import { prisma } from "@/lib/prisma";
import { calculateInvoiceTotal } from "@/lib/tax";
import { isSupportedCurrency } from "@/lib/currency";
import { sanitizeItems, itemsSubtotal, DocumentItemInput } from "@/lib/document-items";

const COMPANY_PDF_FIELDS = { name: true, email: true, phone: true, city: true, address: true, taxId: true } as const;

const INVOICE_STATUSES = ["DRAFT", "SENT", "PAID", "OVERDUE", "CANCELLED"];

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await requirePermission("invoices", "view");
    if (isNextResponse(result)) return result;
    const companyId = result.session.user.companyId;

    const invoice = await prisma.invoice.findFirst({
      where: { id, companyId },
      include: {
        client: true,
        items: true,
        payments: { orderBy: { paidAt: "asc" } },
        company: { select: COMPANY_PDF_FIELDS },
      },
    });

    if (!invoice) {
      return NextResponse.json({ error: "Facture non trouvée" }, { status: 404 });
    }

    return NextResponse.json(invoice);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await requirePermission("invoices", "edit");
    if (isNextResponse(result)) return result;
    const companyId = result.session.user.companyId;

    const body = await request.json();
    const { status, clientId, dueDate, notes, terms, currency, applyTVA, reminderSent } = body;

    const existingInvoice = await prisma.invoice.findFirst({
      where: { id, companyId },
    });

    if (!existingInvoice) {
      return NextResponse.json({ error: "Facture non trouvée" }, { status: 404 });
    }

    const changesContent =
      body.items !== undefined || clientId !== undefined || currency !== undefined || applyTVA !== undefined;
    if (changesContent && existingInvoice.status !== "DRAFT") {
      return NextResponse.json(
        { error: "Seules les factures en brouillon peuvent être modifiées" },
        { status: 400 }
      );
    }

    if (status !== undefined && !INVOICE_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }
    if (currency !== undefined && !isSupportedCurrency(currency)) {
      return NextResponse.json({ error: "Devise non supportée" }, { status: 400 });
    }
    if (dueDate !== undefined && Number.isNaN(new Date(dueDate).getTime())) {
      return NextResponse.json({ error: "Date d'échéance invalide" }, { status: 400 });
    }

    let items: DocumentItemInput[] | null = null;
    if (body.items !== undefined) {
      items = sanitizeItems(body.items);
      if (!items) {
        return NextResponse.json(
          { error: "Chaque ligne doit avoir une description, une quantité positive et un prix valide" },
          { status: 400 }
        );
      }
    }

    if (clientId) {
      const client = await prisma.client.findFirst({ where: { id: clientId, companyId }, select: { id: true } });
      if (!client) {
        return NextResponse.json({ error: "Client introuvable" }, { status: 400 });
      }
    }

    const updateData: Record<string, unknown> = {};

    if (status) {
      updateData.status = status;
      if (status === "PAID") {
        updateData.paidAt = existingInvoice.paidAt ?? new Date();
      } else if (existingInvoice.status === "PAID") {
        updateData.paidAt = null;
      }
    }

    if (clientId) updateData.clientId = clientId;
    if (dueDate) updateData.dueDate = new Date(dueDate);
    if (notes !== undefined) updateData.notes = notes;
    if (terms !== undefined) updateData.terms = terms;
    if (currency) updateData.currency = currency;
    if (applyTVA !== undefined) updateData.applyTVA = Boolean(applyTVA);
    if (reminderSent === true) {
      updateData.reminderSent = true;
      updateData.reminderDate = new Date();
    }
    if (body.isRecurring !== undefined) {
      updateData.isRecurring = Boolean(body.isRecurring);
      updateData.recurrenceInterval = body.isRecurring ? body.recurrenceInterval || "MONTHLY" : null;
      updateData.nextDueDate = body.isRecurring && body.nextDueDate ? new Date(body.nextDueDate) : null;
    }

    if (items || applyTVA !== undefined) {
      const subtotal = items ? itemsSubtotal(items) : existingInvoice.subtotal;
      const { tva, total } = calculateInvoiceTotal(
        subtotal,
        applyTVA !== undefined ? Boolean(applyTVA) : existingInvoice.applyTVA
      );
      updateData.subtotal = subtotal;
      updateData.tvaAmount = tva;
      updateData.total = total;
    }

    const invoice = await prisma.$transaction(async (tx) => {
      if (items) {
        await tx.invoiceItem.deleteMany({ where: { invoiceId: id } });
        await tx.invoiceItem.createMany({
          data: items.map((item) => ({
            invoiceId: id,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.quantity * item.unitPrice,
          })),
        });
      }
      return tx.invoice.update({
        where: { id },
        data: updateData,
        include: {
          client: true,
          items: true,
          payments: { orderBy: { paidAt: "asc" } },
          company: { select: COMPANY_PDF_FIELDS },
        },
      });
    });

    return NextResponse.json(invoice);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await requirePermission("invoices", "delete");
    if (isNextResponse(result)) return result;
    const companyId = result.session.user.companyId;

    const invoice = await prisma.invoice.findFirst({
      where: { id, companyId },
    });

    if (!invoice) {
      return NextResponse.json({ error: "Facture non trouvée" }, { status: 404 });
    }

    await prisma.invoice.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
