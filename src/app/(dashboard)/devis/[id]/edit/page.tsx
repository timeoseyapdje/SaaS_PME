"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { QuoteForm } from "@/components/quotes/QuoteForm";
import { Button } from "@/components/ui/button";
import { Quote } from "@/types";

export default function EditQuotePage() {
  const params = useParams();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params.id) return;
    fetch(`/api/quotes/${params.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setQuote(data))
      .catch(() => setQuote(null))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div>
        <Header title="Modifier le devis" />
        <div className="p-6 flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </div>
    );
  }

  if (!quote || !["DRAFT", "SENT"].includes(quote.status)) {
    return (
      <div>
        <Header title="Modification impossible" />
        <div className="p-6 text-center">
          <p className="text-muted-foreground">
            {quote
              ? "Seuls les devis en brouillon ou envoyés peuvent être modifiés."
              : "Ce devis n'existe pas."}
          </p>
          <Link href={quote ? `/devis/${quote.id}` : "/devis"}>
            <Button variant="outline" className="mt-4">Retour</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header title={`Modifier ${quote.number}`} subtitle={quote.client?.name} />
      <div className="p-6">
        <QuoteForm initialQuote={quote} />
      </div>
    </div>
  );
}
