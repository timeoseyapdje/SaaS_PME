import { prisma } from "@/lib/prisma";

type NumberedModel = "invoice" | "quote" | "purchaseOrder";

async function findNumbers(model: NumberedModel, companyId: string, prefix: string): Promise<string[]> {
  const args = {
    where: { companyId, number: { startsWith: prefix } },
    select: { number: true },
  };
  const rows =
    model === "invoice"
      ? await prisma.invoice.findMany(args)
      : model === "quote"
        ? await prisma.quote.findMany(args)
        : await prisma.purchaseOrder.findMany(args);
  return rows.map((r) => r.number);
}

// Uses the highest existing sequence rather than a row count, so deleting a document
// never makes the next one reuse an existing number.
export async function nextDocumentNumber(
  model: NumberedModel,
  companyId: string,
  code: string,
  date: Date = new Date()
): Promise<string> {
  const prefix = `${code}-${date.getFullYear()}-`;
  const numbers = await findNumbers(model, companyId, prefix);
  const max = numbers.reduce((acc, n) => {
    const seq = parseInt(n.slice(prefix.length), 10);
    return Number.isFinite(seq) && seq > acc ? seq : acc;
  }, 0);
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

export const nextInvoiceNumber = (companyId: string) => nextDocumentNumber("invoice", companyId, "FAC");
export const nextQuoteNumber = (companyId: string) => nextDocumentNumber("quote", companyId, "DEV");
