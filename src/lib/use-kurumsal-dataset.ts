"use client";

import { useEffect, useState } from "react";
import type { KurumsalDataset } from "@/lib/kurumsal-service";

const clientKurumsalCache = new Map<string, KurumsalDataset>();
const inflightKurumsalRequests = new Map<string, Promise<KurumsalDataset | null>>();

function fetchKurumsalWithDedup(symbol: string): Promise<KurumsalDataset | null> {
  const cached = clientKurumsalCache.get(symbol);
  if (cached) return Promise.resolve(cached);

  const existing = inflightKurumsalRequests.get(symbol);
  if (existing) return existing;

  const promise = (async (): Promise<KurumsalDataset | null> => {
    let staticData: KurumsalDataset | null = null;

    // 1. Aşama: Statik Edge CDN (~15 ms — sıfır bekleme)
    try {
      const staticRes = await fetch(`/data/kurumsal/${encodeURIComponent(symbol)}.json`);
      if (staticRes.ok) {
        const parsed = (await staticRes.json()) as KurumsalDataset;
        if (parsed && parsed.hisse) {
          staticData = parsed;
          const isComplete =
            parsed.yabanciOraniPct !== undefined &&
            !(parsed.odenmisSermayeTL !== null && parsed.odenmisSermayeTL > 1_000_000_000_000);
          clientKurumsalCache.set(symbol, parsed);
          if (isComplete) {
            return parsed;
          }
        }
      }
    } catch {
      // Statik dosya yoksa canlı API devralır
    }

    // 2. Aşama: Statik arşivde yoksa veya yabancı oranı eksikse canlı API
    try {
      const apiRes = await fetch(`/api/finai/kurumsal/${encodeURIComponent(symbol)}`);
      const json = await apiRes.json();
      if (apiRes.ok && json?.success && json?.data) {
        const live = json.data as KurumsalDataset;
        clientKurumsalCache.set(symbol, live);
        return live;
      }
    } catch {
      // ignore
    }

    return staticData;
  })().finally(() => {
    inflightKurumsalRequests.delete(symbol);
  });

  inflightKurumsalRequests.set(symbol, promise);
  return promise;
}

/**
 * Varlık sayfası açıldığı anda arka planda sessizce çağrılır;
 * kullanıcı Temettü & Kurumsal veya Ortaklık Yapısı sekmesine geçtiğinde 0 ms'de anında veri hazırdır.
 */
export function prefetchKurumsalDataset(rawSymbol: string): void {
  const symbol = (rawSymbol || "").toUpperCase().replace(/\.IS$/, "").trim();
  if (!symbol || clientKurumsalCache.has(symbol)) return;
  void fetchKurumsalWithDedup(symbol);
}

export function useKurumsalDataset(rawSymbol: string) {
  const symbol = (rawSymbol || "").toUpperCase().replace(/\.IS$/, "").trim();

  const [data, setData] = useState<KurumsalDataset | null>(
    () => clientKurumsalCache.get(symbol) || null
  );
  const [loading, setLoading] = useState<boolean>(() => !clientKurumsalCache.has(symbol));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!symbol) return;

    let cancelled = false;
    const cached = clientKurumsalCache.get(symbol);
    if (cached) {
      setData(cached);
      setLoading(false);
      setError(null);
      if (cached.yabanciOraniPct !== undefined) return;
    } else {
      setData(null);
      setLoading(true);
      setError(null);
    }

    fetchKurumsalWithDedup(symbol).then((result) => {
      if (cancelled) return;
      if (result) {
        setData(result);
        setError(null);
      } else {
        setError("Kurumsal kayıt bulunamadı.");
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [symbol]);

  return { data, loading, error };
}
