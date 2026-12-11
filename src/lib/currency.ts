/**
 * Currency utilities for Cameroonian SME Finance App
 * Supports XAF (FCFA), EUR, USD, CAD
 */

export const CURRENCIES = {
  XAF: {
    code: "XAF",
    symbol: "FCFA",
    name: "Franc CFA BEAC",
    locale: "fr-CM",
    decimals: 0,
  },
  EUR: {
    code: "EUR",
    symbol: "€",
    name: "Euro",
    locale: "fr-FR",
    decimals: 2,
  },
  USD: {
    code: "USD",
    symbol: "$",
    name: "Dollar américain",
    locale: "en-US",
    decimals: 2,
  },
  CAD: {
    code: "CAD",
    symbol: "$ CA",
    name: "Dollar canadien",
    locale: "fr-CA",
    decimals: 2,
  },
};

export type CurrencyCode = keyof typeof CURRENCIES;

export function isSupportedCurrency(code: unknown): code is CurrencyCode {
  return typeof code === "string" && code in CURRENCIES;
}

// Default exchange rates (fallback when API not available)
// Rates relative to XAF
export const DEFAULT_RATES: Record<string, number> = {
  XAF: 1,
  EUR: 655.957, // 1 EUR = 655.957 XAF (fixed rate - CFA franc pegged to Euro)
  USD: 615.0, // Approximate rate
  CAD: 450.0, // Approximate rate
};

/**
 * Convert amount from one currency to another
 */
export function convertCurrency(
  amount: number,
  from: string,
  to: string,
  rates: Record<string, number> = DEFAULT_RATES
): number {
  if (from === to) return amount;

  // Convert to XAF first (base currency)
  const fromRate = rates[from] || 1;
  const toRate = rates[to] || 1;

  const amountInXAF = from === "XAF" ? amount : amount * fromRate;
  const result = to === "XAF" ? amountInXAF : amountInXAF / toRate;

  return result;
}

/**
 * Format amount as currency string
 */
export function formatCurrency(
  amount: number,
  currencyCode: string = "XAF"
): string {
  const currency = CURRENCIES[currencyCode as keyof typeof CURRENCIES];

  if (!currency) {
    return `${amount.toFixed(2)} ${currencyCode}`;
  }

  if (currencyCode === "XAF") {
    // French-Cameroonian format: 1 000 000 FCFA
    // Replace all unicode spaces (narrow no-break space, no-break space) with regular space
    // to avoid rendering issues in PDF exports (jsPDF shows them as slashes)
    const formatted = new Intl.NumberFormat("fr-FR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
    return formatted.replace(/[\u00A0\u202F\u2009]/g, " ") + " FCFA";
  }

  if (currencyCode === "CAD") {
    // Explicit "$ CA" so it can't be confused with USD on the same document
    const formatted = new Intl.NumberFormat("fr-CA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
    return formatted.replace(/[\u00A0\u202F\u2009]/g, " ") + " $ CA";
  }

  const formatted = new Intl.NumberFormat(currency.locale, {
    style: "currency",
    currency: currency.code,
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  }).format(amount);
  return formatted.replace(/[\u00A0\u202F\u2009]/g, " ");
}

/**
 * Format number with currency symbol prefix
 */
export function formatWithSymbol(
  amount: number,
  currencyCode: string = "XAF"
): string {
  const currency = CURRENCIES[currencyCode as keyof typeof CURRENCIES];
  if (!currency) return formatCurrency(amount, currencyCode);

  const formatted = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  }).format(amount).replace(/[\u00A0\u202F\u2009]/g, " ");

  if (currencyCode === "XAF") {
    return `${formatted} FCFA`;
  } else if (currencyCode === "EUR") {
    return `${formatted} €`;
  } else if (currencyCode === "CAD") {
    return `${formatted} $ CA`;
  } else {
    return `$${formatted}`;
  }
}

/**
 * Parse a currency string to number
 */
export function parseCurrencyString(value: string): number {
  // Remove all non-numeric characters except decimal point
  const cleaned = value.replace(/[^\d.,]/g, "").replace(",", ".");
  return parseFloat(cleaned) || 0;
}

/**
 * Get currency display info
 */
export function getCurrencyInfo(code: string) {
  return CURRENCIES[code as keyof typeof CURRENCIES] || null;
}

/**
 * Format amount compactly for KPI cards
 */
export function formatCompact(amount: number, currency: string = "XAF"): string {
  const absAmount = Math.abs(amount);
  const suffix = CURRENCIES[currency as CurrencyCode]?.symbol ?? currency;

  if (absAmount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(1)}G ${suffix}`;
  } else if (absAmount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1)}M ${suffix}`;
  } else if (absAmount >= 1_000) {
    return `${(amount / 1_000).toFixed(0)}K ${suffix}`;
  }

  return formatCurrency(amount, currency);
}

/**
 * All currency codes list
 */
export const CURRENCY_CODES = Object.keys(CURRENCIES) as Array<
  keyof typeof CURRENCIES
>;

export const CURRENCY_OPTIONS: Array<{ value: CurrencyCode; label: string }> = [
  { value: "XAF", label: "FCFA (XAF)" },
  { value: "EUR", label: "Euro (EUR)" },
  { value: "USD", label: "Dollar US (USD)" },
  { value: "CAD", label: "Dollar canadien (CAD)" },
];
