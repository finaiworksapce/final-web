import { RawNewsItem } from '../types';
import { queryKapArchive } from '@/lib/kap-mynet-storage';

/**
 * 4. İzinli Kaynak: Resmi KAP (Mynet Finans -> Supabase File Storage Arşivi)
 * Hissenin 1 Aralık 2026'dan itibaren arşivlenmiş tüm maddi KAP bildirimlerini
 * 0 Postgres DB yüküyle milisaniyeler içinde Narrative Engine'e besler.
 */
export async function fetchMynetKapNews(symbol: string): Promise<RawNewsItem[]> {
  const cleanSymbol = symbol.toUpperCase().trim();
  if (!cleanSymbol) return [];

  try {
    const result = await queryKapArchive({
      symbol: cleanSymbol,
      onlyMaterial: true,
      page: 1,
      limit: 12,
    });

    return result.items.map((item) => ({
      id: `mynet-kap-${item.id}`,
      source: 'mynet_kap',
      sourceLabel: 'Resmi KAP (Mynet)',
      title: `${item.companyTitle} — ${item.header}`,
      link: item.detailUrl,
      date: item.dateTr,
      snippet: `[${item.category}] ${item.companyTitle}: ${item.header}`,
    }));
  } catch (err) {
    console.warn('[Mynet KAP Source Fetch Warning]:', err instanceof Error ? err.message : err);
    return [];
  }
}
