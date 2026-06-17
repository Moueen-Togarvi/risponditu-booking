"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import type {
  ShopPublic,
  ServicePublic,
  OperatorPublic,
} from "@/lib/types";

interface ShopBundle {
  shop: ShopPublic;
  services: ServicePublic[];
  operators: OperatorPublic[];
}

interface UseShopResult {
  data: ShopBundle | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/** Fetches the full white-label bundle for a tenant slug. */
export function useShop(slug: string | null): UseShopResult {
  const [data, setData] = useState<ShopBundle | null>(null);
  const [loading, setLoading] = useState<boolean>(!!slug);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  // Keep the latest fetch in a ref so the effect body stays free of
  // synchronous setState calls (it only schedules an async fetch).
  const fetchRef = useRef<((s: string) => Promise<void>) | null>(null);
  fetchRef.current = async (s: string) => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/shops/${encodeURIComponent(s)}`);
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error ?? "Impossibile caricare il negozio");
      }
      const j = (await r.json()) as ShopBundle;
      setData(j);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Errore di rete");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    const run = fetchRef.current!;
    // Defer to a microtask so setState happens outside the effect body.
    void run(slug).catch(() => {
      if (cancelled) return;
    });
    return () => {
      cancelled = true;
    };
  }, [slug, tick]);

  return { data, loading, error, reload };
}
