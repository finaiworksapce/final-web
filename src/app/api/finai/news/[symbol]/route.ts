export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { normalizeSymbol } from '@/lib/api/finai-symbol';
import { apiSuccess, apiError } from '@/lib/api/finai-api-response';
import { sectorMapping } from '@/data/sectorMapping';
import { queryKapArchive, ensureKapArchiveFresh } from '@/lib/kap-mynet-storage';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ symbol: string }> }
) {
  const { symbol: rawSymbol } = await params;
  const symbol = normalizeSymbol(rawSymbol);
  if (!symbol) return apiError('INVALID_SYMBOL', 'Geçersiz sembol formatı');

  const sector = sectorMapping[symbol] || 'BIST Şirket';

  try {
    // Arka planda arşiv tazeliğini tetikle (kullanıcıyı 2 saniye bekletmeden!)
    void ensureKapArchiveFresh().catch(() => {});

    // 1. Paralel olarak: (A) Supabase File Storage Resmi Mynet KAP Arşivi + (B) Google News RSS (hızlı timeout)
    const [kapResult, rssArticles] = await Promise.all([
      queryKapArchive({ symbol, onlyMaterial: false, page: 1, limit: 35 }).catch(() => ({
        items: [],
        total: 0,
        page: 1,
        totalPages: 1,
        index: null,
        categories: [],
      })),
      (async () => {
        try {
          const query = encodeURIComponent(`${symbol} hisse haber KAP bilanço`);
          const url = `https://news.google.com/rss/search?q=${query}&hl=tr&gl=TR&ceid=TR:tr`;
          const res = await fetch(url, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
            signal: AbortSignal.timeout(1500),
            next: { revalidate: 180 },
          });
          if (!res.ok) return [];
          const xmlText = await res.text();
          const list: any[] = [];
          const itemRegex = /<item>[\s\S]*?<title>(.*?)<\/title>[\s\S]*?<link>(.*?)<\/link>[\s\S]*?<pubDate>(.*?)<\/pubDate>(?:[\s\S]*?<description>([\s\S]*?)<\/description>)?/g;
          let match;
          let index = 1;
          while ((match = itemRegex.exec(xmlText)) !== null && list.length < 12) {
            const rawTitle = match[1] || '';
            const titleClean = rawTitle
              .replace(/<!\[CDATA\[(.*?)\]\]>/g, '$1')
              .replace(/&quot;/g, '"')
              .replace(/&amp;/g, '&')
              .replace(/\s*-\s*[\w\.\s]+$/g, '')
              .trim();
            const rawDesc = match[4] || '';
            const descClean = rawDesc
              .replace(/<!\[CDATA\[(.*?)\]\]>/g, '$1')
              .replace(/<[^>]+>/g, '')
              .replace(/&nbsp;/g, ' ')
              .replace(/&quot;/g, '"')
              .replace(/&amp;/g, '&')
              .trim();
            const pubDateRaw = match[3];
            let category = 'Şirket Haberi';
            if (titleClean.toLowerCase().includes('kap') || titleClean.toLowerCase().includes('bildirim')) {
              category = 'KAP Bildirimi';
            } else if (titleClean.toLowerCase().includes('analiz') || titleClean.toLowerCase().includes('hedef') || titleClean.toLowerCase().includes('kâr')) {
              category = 'Finansal Analiz';
            } else if (titleClean.toLowerCase().includes('bist') || titleClean.toLowerCase().includes('borsa') || titleClean.toLowerCase().includes('rekor')) {
              category = 'Piyasa Gelişmesi';
            }
            const dateObj = new Date(pubDateRaw);
            const timeFormatted = isNaN(dateObj.getTime())
              ? 'Bugün'
              : dateObj.toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
            const bodyText = descClean && descClean.length > 20 ? descClean : titleClean;
            list.push({
              id: `${symbol}-news-${index++}`,
              symbol,
              title: titleClean,
              category,
              pubDate: timeFormatted,
              publishedAt: isNaN(dateObj.getTime()) ? new Date().toISOString() : dateObj.toISOString(),
              summary: titleClean,
              content: bodyText,
              source: 'Basın Akışı',
              url: match[2] || undefined,
            });
          }
          return list;
        } catch {
          return [];
        }
      })(),
    ]);

    // Convert archived Mynet KAP items into unified News Studio format (keeping kapId for full detail loading!)
    const kapArticles = kapResult.items.map((kap) => ({
      id: `kap-${kap.id}`,
      kapId: kap.id,
      symbol,
      title: `${kap.header} — ${kap.companyTitle}`,
      category: `KAP Bildirimi · ${kap.category}`,
      kapCategory: kap.category,
      isMaterial: kap.isMaterial,
      pubDate: kap.dateTr,
      publishedAt: kap.publishedAt,
      summary: `${kap.companyTitle} tarafından yayımlanan resmi KAP bildirimi: ${kap.header}.`,
      content: `${kap.companyTitle} — ${kap.header} (${kap.dateTr}). Detaylı resmi KAP metni açıldığında canlı olarak yüklenir.`,
      source: 'Resmi KAP (Mynet Arşivi)',
      url: kap.detailUrl,
    }));

    const combined = [...kapArticles, ...rssArticles].sort(
      (a, b) => new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime()
    );

    if (combined.length === 0) {
      return apiSuccess([], { total: 0, kapCount: 0, status: 'DATA_UNAVAILABLE', message: 'Doğrulanmış güncel haber veya KAP duyurusu bulunamadı.' }, symbol);
    }

    return apiSuccess(
      combined,
      {
        total: combined.length,
        kapCount: kapArticles.length,
        pressCount: rssArticles.length,
        sector,
        archiveSince: kapResult.index?.sinceDate || '2026-12-01',
      },
      symbol
    );
  } catch (error: any) {
    return apiSuccess([], { total: 0, status: 'DATA_UNAVAILABLE', message: 'Haber akışına erişilemedi.' }, symbol);
  }
}
