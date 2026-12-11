import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkInvoiceQuota } from "@/lib/plan-limits";
import { calculateInvoiceTotal } from "@/lib/tax";
import { requirePermission, isNextResponse } from "@/lib/auth-permissions";
import { nextInvoiceNumber } from "@/lib/numbering";
import { sanitizeItems, itemsSubtotal } from "@/lib/document-items";
import { isSupportedCurrency } from "@/lib/currency";

export async function GET(request: Request) {
  try {
    const result = await requirePermission("invoices", "view");
    if (isNextResponse(result)) return result;
    const companyId = result.session.user.companyId;

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const clientId = searchParams.get("clientId");
    const search = searchParams.get("search");

    const where: Record<string, unknown> = { companyId };
    if (status && status !== "ALL") where.status = status;
    if (clientId) where.clientId = clientId;
    if (search) {
      where.OR = [
        { number: { contains: search, mode: "insensitive" } },
        { client: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        client: { select: { id: true, name: true, email: true } },
        items: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(invoices);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const result = await requirePermission("invoices", "create");
    if (isNextResponse(result)) return result;
    const companyId = result.session.user.companyId;

    const quotaError = await checkInvoiceQuota(companyId);
    if (quotaError) return quotaError;

    const body = await request.json();
    const { clientId, dueDate, notes, terms, currency, applyTVA, status, isRecurring, recurrenceInterval, nextDueDate } = body;

    if (!clientId || !dueDate || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "Données manquantes: clientId, dueDate et items sont requis" },
        { status: 400 }
      );
    }

    const items = sanitizeItems(body.items);
    if (!items) {
      return NextResponse.json(
        { error: "Chaque ligne doit avoir une description, une quantité positive et un prix valide" },
        { status: 400 }
      );
    }

    if (Number.isNaN(new Date(dueDate).getTime())) {
      return NextResponse.json({ error: "Date d'échéance invalide" }, { status: 400 });
    }

    if (currency !== undefined && !isSupportedCurrency(currency)) {
      return NextResponse.json({ error: "Devise non supportée" }, { status: 400 });
    }

    if (status !== undefined && !["DRAFT", "SENT"].includes(status)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }

    const client = await prisma.client.findFirst({ where: { id: clientId, companyId }, select: { id: true } });
    if (!client) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 400 });
    }

    const number = await nextInvoiceNumber(companyId);

    const subtotal = itemsSubtotal(items);
    const { tva, total } = calculateInvoiceTotal(subtotal, applyTVA ?? true);

    const invoice = await prisma.invoice.create({
      data: {
        companyId,
        clientId,
        number,
        status: status || "DRAFT",
        dueDate: new Date(dueDate),
        currency: currency || "XAF",
        subtotal,
        tvaAmount: tva,
        total,
        applyTVA: applyTVA ?? true,
        notes,
        terms,
        isRecurring: isRecurring ?? false,
        recurrenceInterval: isRecurring ? (recurrenceInterval || null) : null,
        nextDueDate: isRecurring && nextDueDate ? new Date(nextDueDate) : null,
        items: {
          create: items.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.quantity * item.unitPrice,
          })),
        },
      },
      include: { client: true, items: true },
    });

    return NextResponse.json(invoice, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
