"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { InvoiceForm } from "@/components/invoices/InvoiceForm";
import { Button } from "@/components/ui/button";
import { Invoice } from "@/types";

export default function EditInvoicePage() {
  const params = useParams();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params.id) return;
    fetch(`/api/invoices/${params.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setInvoice(data))
      .catch(() => setInvoice(null))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div>
        <Header title="Modifier la facture" />
        <div className="p-6 flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </div>
    );
  }

  if (!invoice || invoice.status !== "DRAFT") {
    return (
      <div>
        <Header title="Modification impossible" />
        <div className="p-6 text-center">
          <p className="text-muted-foreground">
            {invoice
              ? "Seules les factures en brouillon peuvent être modifiées. Dupliquez-la pour créer un nouveau brouillon."
              : "Cette facture n'existe pas."}
          </p>
          <Link href={invoice ? `/invoices/${invoice.id}` : "/invoices"}>
            <Button variant="outline" className="mt-4">Retour</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header title={`Modifier ${invoice.number}`} subtitle={invoice.client?.name} />
      <div className="p-6">
        <InvoiceForm initialInvoice={invoice} />
      </div>
    </div>
  );
}
