import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { CURRENCY_CODES, DEFAULT_RATES } from "@/lib/currency";

const RATES_URL = "https://open.er-api.com/v6/latest/XAF";
// The CFA franc is pegged to the euro: never let a market feed drift from the legal parity
const EUR_PEG = 655.957;

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  try {
    const res = await fetch(RATES_URL, { next: { revalidate: 6 * 60 * 60 } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      result?: string;
      rates?: Record<string, number>;
      time_last_update_unix?: number;
    };
    if (data.result !== "success" || !data.rates) throw new Error("Réponse invalide");

    const rates: Record<string, number> = { XAF: 1, EUR: EUR_PEG };
    for (const code of CURRENCY_CODES) {
      if (code === "XAF" || code === "EUR") continue;
      const perXaf = data.rates[code];
      // The feed gives units per 1 XAF; the app stores XAF per 1 unit
      rates[code] = perXaf > 0 ? 1 / perXaf : DEFAULT_RATES[code];
    }

    return NextResponse.json({
      rates,
      source: "live",
      updatedAt: data.time_last_update_unix
        ? new Date(data.time_last_update_unix * 1000).toISOString()
        : new Date().toISOString(),
    });
  } catch (error) {
    console.error("Currency rates fetch failed:", error);
    return NextResponse.json({ rates: DEFAULT_RATES, source: "fallback", updatedAt: null });
  }
}
