export interface DocumentItemInput {
  description: string;
  quantity: number;
  unitPrice: number;
}

// Returns null when an item is invalid, so routes can answer 400 instead of storing NaN totals
export function sanitizeItems(raw: unknown): DocumentItemInput[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const items: DocumentItemInput[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") return null;
    const { description, quantity, unitPrice } = entry as Record<string, unknown>;
    const desc = typeof description === "string" ? description.trim() : "";
    const qty = Number(quantity);
    const price = Number(unitPrice);
    if (!desc || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) {
      return null;
    }
    items.push({ description: desc, quantity: qty, unitPrice: price });
  }
  return items;
}

export function itemsSubtotal(items: DocumentItemInput[]): number {
  return items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
}
