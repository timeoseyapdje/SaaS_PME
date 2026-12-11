"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, Loader2, Info, Copy } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CURRENCY_OPTIONS,
  DEFAULT_RATES,
  convertCurrency,
  formatCurrency,
} from "@/lib/currency";
import { useDefaultCurrency } from "@/hooks/useDefaultCurrency";
import { useToast } from "@/hooks/use-toast";

type RatesSource = "live" | "fallback";

function formatRate(value: number): string {
  const decimals = value >= 100 ? 2 : value >= 1 ? 4 : 6;
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: decimals })
    .format(value)
    .replace(/[   ]/g, " ");
}

export default function CurrencyConverterPage() {
  const { toast } = useToast();
  const [amount, setAmount] = useState("1000");
  const [from, setFrom] = useState("CAD");
  const [to, setTo] = useState("XAF");
  const [rates, setRates] = useState<Record<string, number>>(DEFAULT_RATES);
  const [source, setSource] = useState<RatesSource>("fallback");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loadingRates, setLoadingRates] = useState(true);

  useDefaultCurrency((currency) => {
    setTo(currency);
    if (currency === from) setFrom(currency === "XAF" ? "CAD" : "XAF");
  });

  useEffect(() => {
    fetch("/api/currency/rates")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.rates) {
          setRates(data.rates);
          setSource(data.source);
          setUpdatedAt(data.updatedAt);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingRates(false));
  }, []);

  const value = Number(amount.replace(",", "."));
  const valid = amount.trim() !== "" && Number.isFinite(value) && value >= 0;
  const result = valid ? convertCurrency(value, from, to, rates) : 0;
  const unitRate = convertCurrency(1, from, to, rates);

  const allConversions = useMemo(
    () =>
      CURRENCY_OPTIONS.filter((c) => c.value !== from).map((c) => ({
        ...c,
        converted: valid ? convertCurrency(value, from, c.value, rates) : 0,
        rate: convertCurrency(1, from, c.value, rates),
      })),
    [from, rates, valid, value]
  );

  function swap() {
    setFrom(to);
    setTo(from);
  }

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(formatCurrency(result, to));
      toast({ title: "Montant copié" });
    } catch {
      toast({ title: "Copie impossible", variant: "destructive" });
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Header title="Convertisseur de devises" subtitle="FCFA, Euro, Dollar US, Dollar canadien" />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Convertir un montant</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto_1fr] gap-4 items-end">
            <div className="space-y-2">
              <Label htmlFor="amount">Montant</Label>
              <Input
                id="amount"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>De</Label>
              <Select value={from} onValueChange={setFrom}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCY_OPTIONS.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={swap}
              title="Inverser les devises"
              className="justify-self-center"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </Button>
            <div className="space-y-2">
              <Label>Vers</Label>
              <Select value={to} onValueChange={setTo}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCY_OPTIONS.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-muted/30 p-5 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-muted-foreground">
                {valid ? formatCurrency(value, from) : "—"} =
              </p>
              <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                {valid ? formatCurrency(result, to) : "Montant invalide"}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                1 {from} = {formatRate(unitRate)} {to}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={copyResult} disabled={!valid}>
              <Copy className="w-4 h-4 mr-2" />
              Copier
            </Button>
          </div>

          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            {loadingRates ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin mt-0.5" />
            ) : (
              <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            )}
            <span>
              {loadingRates
                ? "Chargement des taux du jour..."
                : source === "live"
                  ? `Taux du marché${updatedAt ? ` mis à jour le ${new Date(updatedAt).toLocaleString("fr-FR")}` : ""}. `
                  : "Taux du jour indisponibles : taux indicatifs utilisés. "}
              L&apos;euro suit la parité fixe 1 EUR = 655,957 FCFA. Montants donnés à titre indicatif.
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {valid ? formatCurrency(value, from) : "—"} dans les autres devises
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {allConversions.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setTo(c.value)}
                className="w-full flex items-center justify-between px-6 py-3 text-left hover:bg-muted/50 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{c.label}</p>
                  <p className="text-xs text-muted-foreground">
                    1 {from} = {formatRate(c.rate)} {c.value}
                  </p>
                </div>
                <p className="text-sm font-semibold">{valid ? formatCurrency(c.converted, c.value) : "—"}</p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
