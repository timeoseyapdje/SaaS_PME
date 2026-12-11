import { NextResponse } from "next/server";
import { requirePermission, isNextResponse } from "@/lib/auth-permissions";
import { prisma } from "@/lib/prisma";
import { calculateInvoiceTotal } from "@/lib/tax";
import { isSupportedCurrency } from "@/lib/currency";
import { sanitizeItems, itemsSubtotal, DocumentItemInput } from "@/lib/document-items";

const EDITABLE_QUOTE_STATUSES = ["DRAFT", "SENT", "ACCEPTED", "REJECTED", "EXPIRED"];

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await requirePermission("quotes", "view");
    if (isNextResponse(result)) return result;
    const companyId = result.session.user.companyId;

    const quote = await prisma.quote.findFirst({
      where: { id, companyId },
      include: { client: true, items: true },
    });

    if (!quote) {
      return NextResponse.json({ error: "Devis non trouvé" }, { status: 404 });
    }

    return NextResponse.json(quote);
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
    const result = await requirePermission("quotes", "edit");
    if (isNextResponse(result)) return result;
    const companyId = result.session.user.companyId;

    const body = await request.json();
    const { status, clientId, validUntil, notes, terms, currency, applyTVA } = body;

    const existing = await prisma.quote.findFirst({ where: { id, companyId } });
    if (!existing) {
      return NextResponse.json({ error: "Devis non trouvé" }, { status: 404 });
    }

    const changesContent =
      body.items !== undefined || clientId !== undefined || currency !== undefined || applyTVA !== undefined;
    if (changesContent && !["DRAFT", "SENT"].includes(existing.status)) {
      return NextResponse.json(
        { error: "Seuls les devis en brouillon ou envoyés peuvent être modifiés" },
        { status: 400 }
      );
    }

    // CONVERTED is only set by the convert route, which also creates the invoice
    if (status !== undefined && !EDITABLE_QUOTE_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }
    if (currency !== undefined && !isSupportedCurrency(currency)) {
      return NextResponse.json({ error: "Devise non supportée" }, { status: 400 });
    }
    if (validUntil !== undefined && Number.isNaN(new Date(validUntil).getTime())) {
      return NextResponse.json({ error: "Date de validité invalide" }, { status: 400 });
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
    if (status) updateData.status = status;
    if (clientId) updateData.clientId = clientId;
    if (validUntil) updateData.validUntil = new Date(validUntil);
    if (notes !== undefined) updateData.notes = notes;
    if (terms !== undefined) updateData.terms = terms;
    if (currency) updateData.currency = currency;
    if (applyTVA !== undefined) updateData.applyTVA = Boolean(applyTVA);

    if (items || applyTVA !== undefined) {
      const subtotal = items ? itemsSubtotal(items) : existing.subtotal;
      const { tva, total } = calculateInvoiceTotal(
        subtotal,
        applyTVA !== undefined ? Boolean(applyTVA) : existing.applyTVA
      );
      updateData.subtotal = subtotal;
      updateData.tvaAmount = tva;
      updateData.total = total;
    }

    const quote = await prisma.$transaction(async (tx) => {
      if (items) {
        await tx.quoteItem.deleteMany({ where: { quoteId: id } });
        await tx.quoteItem.createMany({
          data: items.map((item) => ({
            quoteId: id,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.quantity * item.unitPrice,
          })),
        });
      }
      return tx.quote.update({
        where: { id },
        data: updateData,
        include: { client: true, items: true },
      });
    });

    return NextResponse.json(quote);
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
    const result = await requirePermission("quotes", "delete");
    if (isNextResponse(result)) return result;
    const companyId = result.session.user.companyId;

    const quote = await prisma.quote.findFirst({ where: { id, companyId } });
    if (!quote) {
      return NextResponse.json({ error: "Devis non trouvé" }, { status: 404 });
    }

    await prisma.quote.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
