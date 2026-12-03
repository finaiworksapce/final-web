"use client";

import { useEffect, useState } from "react";
import type { KurumsalDataset } from "@/lib/kurumsal-service";

const clientKurumsalCache = new Map<string, KurumsalDataset>();

/**
 * Ortaklık Yapısı, Temettü Dağıtımı ve Sermaye Artırımları için paylaşımlı istemci kancası.
 * Önce statik Edge CDN (/data/kurumsal/{SYMBOL}.json) üzerinden ~15 ms'de yükler;
 * statik arşivde olmayan yeni halka arzlarda canlı /api/finai/kurumsal/{SYMBOL} uç noktasını kullanır.
 */
export function useKurumsalDataset(rawSymbol: string) {
  const symbol = (rawSymbol || "").toUpperCase().replace(/\.IS$/, "").trim();

  const [data, setData] = useState<KurumsalDataset | null>(
    () => clientKurumsalCache.get(symbol) || null
  );
  const [loading, setLoading] = useState<boolean>(() => !clientKurumsalCache.has(symbol));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!symbol) return;

    const cached = clientKurumsalCache.get(symbol);
    if (cached) {
      setData(cached);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setData(null);
    setLoading(true);
    setError(null);

    (async () => {
      // 1. Aşama: Statik Edge CDN (~15 ms — sıfır bekleme)
      try {
        const staticRes = await fetch(`/data/kurumsal/${encodeURIComponent(symbol)}.json`, {
          signal: controller.signal
        });
        if (staticRes.ok) {
          const parsed = (await staticRes.json()) as KurumsalDataset;
          if (parsed && parsed.hisse) {
            clientKurumsalCache.set(symbol, parsed);
            if (!controller.signal.aborted) {
              setData(parsed);
              setLoading(false);
            }
            return;
          }
        }
      } catch (err: any) {
        if (err?.name === "AbortError") return;
      }

      // 2. Aşama: Statik arşivde yoksa canlı API
      try {
        const apiRes = await fetch(`/api/finai/kurumsal/${encodeURIComponent(symbol)}`, {
          signal: controller.signal
        });
        const json = await apiRes.json();
        if (apiRes.ok && json?.success && json?.data) {
          const live = json.data as KurumsalDataset;
          clientKurumsalCache.set(symbol, live);
          if (!controller.signal.aborted) {
            setData(live);
            setLoading(false);
          }
          return;
        }
        if (!controller.signal.aborted) {
          setError(json?.error || "Kurumsal kayıt bulunamadı.");
          setLoading(false);
        }
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setError("Kurumsal veriler yüklenirken hata oluştu.");
          setLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, [symbol]);

  return { data, loading, error };
}
