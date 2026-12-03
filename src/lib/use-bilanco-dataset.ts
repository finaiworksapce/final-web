"use client";

import { useCallback, useEffect, useState } from "react";
import type { BilancoDataset } from "@/lib/bilanco-service";
import { BASELINE_USDTRY_QUARTER_RATES } from "@/lib/usdtry-quarterly-rates";

interface CachedBilancoEntry {
  dataset: BilancoDataset;
  fxRates: Record<string, number>;
  liveSynced: boolean;
}

// Modül seviyesinde paylaşılan anlık istemci önbelleği (Genel Bakış <-> Finansal Tablolar arası 0 ms geçiş)
const clientBilancoCache = new Map<string, CachedBilancoEntry>();

export function useBilancoDataset(
  rawSymbol: string,
  initialDataset?: BilancoDataset | null
) {
  const symbol = (rawSymbol || "").toUpperCase().replace(".IS", "").trim();

  const getInitialEntry = (): CachedBilancoEntry | null => {
    const cached = clientBilancoCache.get(symbol);
    if (cached) return cached;
    if (initialDataset && initialDataset.hisse === symbol) {
      const entry: CachedBilancoEntry = {
        dataset: initialDataset,
        fxRates: BASELINE_USDTRY_QUARTER_RATES,
        liveSynced: false
      };
      clientBilancoCache.set(symbol, entry);
      return entry;
    }
    return null;
  };

  const initialEntry = getInitialEntry();

  const [dataset, setDataset] = useState<BilancoDataset | null>(
    initialEntry?.dataset || null
  );
  const [fxRates, setFxRates] = useState<Record<string, number>>(
    initialEntry?.fxRates || BASELINE_USDTRY_QUARTER_RATES
  );
  const [loading, setLoading] = useState<boolean>(!initialEntry);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDataset = useCallback(
    async (forceRefresh: boolean = false, signal?: AbortSignal) => {
      if (!symbol) return;

      const existing = clientBilancoCache.get(symbol);
      if (!forceRefresh && existing) {
        setDataset(existing.dataset);
        setFxRates(existing.fxRates);
        setLoading(false);
        setErrorMsg(null);
        // Eğer canlı arka plan kontrolü zaten yapıldıysa ek istek atma
        if (existing.liveSynced) return;
      }

      let renderedFromStatic = Boolean(existing);

      // 1. AŞAMA (ANLIK ~20 ms): Statik Edge CDN dosyasından doğrudan oku — 0 bekleme!
      if (!forceRefresh && !renderedFromStatic) {
        setLoading(true);
        setErrorMsg(null);
        try {
          const staticRes = await fetch(
            `/data/bilanco/${encodeURIComponent(symbol)}.json`,
            { signal }
          );
          if (staticRes.ok) {
            const staticData = (await staticRes.json()) as BilancoDataset;
            if (
              staticData &&
              Array.isArray(staticData.donemler) &&
              Array.isArray(staticData.kalemler)
            ) {
              const entry: CachedBilancoEntry = {
                dataset: staticData,
                fxRates: BASELINE_USDTRY_QUARTER_RATES,
                liveSynced: false
              };
              clientBilancoCache.set(symbol, entry);
              if (!signal?.aborted) {
                setDataset(staticData);
                setFxRates(BASELINE_USDTRY_QUARTER_RATES);
                setLoading(false);
              }
              renderedFromStatic = true;
            }
          }
        } catch (err: any) {
          if (err?.name === "AbortError") return;
          // Statik dosya yoksa (yeni halka arz) canlı API aşağıda devralır
        }
      }

      // 2. AŞAMA (SESSİZ ARKA PLAN SENKRONİZASYONU): Yeni çeyrek veya güncel kur varsa sessizce birleştir
      try {
        const apiUrl = forceRefresh
          ? `/api/finai/bilanco/${encodeURIComponent(symbol)}?refresh=1`
          : `/api/finai/bilanco/${encodeURIComponent(symbol)}`;

        const apiRes = await fetch(apiUrl, { signal });
        const json = await apiRes.json();

        if (!apiRes.ok || !json?.success || !json?.data) {
          if (!renderedFromStatic && !signal?.aborted) {
            setErrorMsg(json?.error?.message || "Resmi mali tablo bulunamadı.");
            setLoading(false);
          }
          return;
        }

        const liveData = json.data as BilancoDataset;
        const mergedFx: Record<string, number> = {
          ...BASELINE_USDTRY_QUARTER_RATES,
          ...(json.fxRates && typeof json.fxRates === "object" ? json.fxRates : {})
        };

        clientBilancoCache.set(symbol, {
          dataset: liveData,
          fxRates: mergedFx,
          liveSynced: true
        });

        if (!signal?.aborted) {
          setDataset(liveData);
          setFxRates(mergedFx);
          setLoading(false);
          setErrorMsg(null);
        }
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        if (!renderedFromStatic && !signal?.aborted) {
          setErrorMsg(err?.message || "Mali tablo yüklenirken hata oluştu.");
          setLoading(false);
        }
      }
    },
    [symbol]
  );

  useEffect(() => {
    const controller = new AbortController();
    const cached = clientBilancoCache.get(symbol);
    if (cached) {
      setDataset(cached.dataset);
      setFxRates(cached.fxRates);
      setLoading(false);
      setErrorMsg(null);
    } else if (initialDataset && initialDataset.hisse === symbol) {
      const entry: CachedBilancoEntry = {
        dataset: initialDataset,
        fxRates: BASELINE_USDTRY_QUARTER_RATES,
        liveSynced: false
      };
      clientBilancoCache.set(symbol, entry);
      setDataset(initialDataset);
      setFxRates(BASELINE_USDTRY_QUARTER_RATES);
      setLoading(false);
      setErrorMsg(null);
    } else {
      setDataset(null);
      setLoading(true);
      setErrorMsg(null);
    }

    loadDataset(false, controller.signal);
    return () => controller.abort();
  }, [symbol, initialDataset, loadDataset]);

  return {
    dataset,
    fxRates,
    loading,
    errorMsg,
    refetch: () => loadDataset(true)
  };
}
