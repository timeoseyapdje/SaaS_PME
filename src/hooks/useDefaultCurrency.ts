"use client";

import { useEffect } from "react";

// Applies the company's default currency once loaded, unless the form already has one (edit mode)
export function useDefaultCurrency(apply: (currency: string) => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetch("/api/me/company")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.currency) apply(data.currency);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);
}
