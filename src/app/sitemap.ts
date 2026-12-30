import { MetadataRoute } from 'next';
import { SEO_PUBLIC_STOCK_SYMBOLS } from '@/lib/seo-public-stock-symbols';
import {
  SEO_SECTOR_DEFINITIONS,
  getSymbolBilancoLastModified,
  isNonCorporateInstrument,
  loadBilancoManifestSync,
} from '@/lib/seo-bilanco-helper';
import { getActiveAcademyTopics } from '@/data/academy/unit-1';
import { SEO_BIST_LISTS } from '@/lib/seo-bist-lists';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://finaiworkspace.com';
  const manifest = loadBilancoManifestSync();

  // Gerçek bilanço arşiv güncelleme tarihi ve günlük BIST piyasa güncelleme tarihi
  const bilancoLastMod = manifest?.generatedAt
    ? new Date(manifest.generatedAt)
    : new Date('2026-12-29T09:00:00.000Z');
  const todayIso = new Date().toISOString().slice(0, 10);
  const dailyMarketLastMod = new Date(`${todayIso}T09:00:00.000Z`);
  const staticLastMod = new Date('2026-12-29T00:00:00.000Z');

  // Ana Sayfa, Hub ve Yalnızca İndekslenebilir Statik Sayfalar (/legal/* noindex olduğu için hariç)
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified: dailyMarketLastMod, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/varlik`, lastModified: dailyMarketLastMod, changeFrequency: 'daily', priority: 0.95 },
    { url: `${baseUrl}/sektorler`, lastModified: dailyMarketLastMod, changeFrequency: 'daily', priority: 0.92 },
    { url: `${baseUrl}/haberler`, lastModified: dailyMarketLastMod, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/kap-haberleri`, lastModified: dailyMarketLastMod, changeFrequency: 'daily', priority: 0.92 },
    { url: `${baseUrl}/takvim`, lastModified: dailyMarketLastMod, changeFrequency: 'daily', priority: 0.85 },
    { url: `${baseUrl}/takvim/bilanco`, lastModified: dailyMarketLastMod, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/takvim/temettu`, lastModified: dailyMarketLastMod, changeFrequency: 'daily', priority: 0.85 },
    { url: `${baseUrl}/takvim/sermaye-artirimi`, lastModified: dailyMarketLastMod, changeFrequency: 'daily', priority: 0.85 },
    { url: `${baseUrl}/takvim/halka-arz`, lastModified: dailyMarketLastMod, changeFrequency: 'daily', priority: 0.85 },
    { url: `${baseUrl}/takvim/ekonomi`, lastModified: dailyMarketLastMod, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/akademi`, lastModified: staticLastMod, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/ornek-portfoy`, lastModified: staticLastMod, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/about`, lastModified: staticLastMod, changeFrequency: 'monthly', priority: 0.5 },
  ];

  // FinAi Akademi Ders Sayfaları (/akademi/[slug]) — yalnızca yayında olan dersler
  const academyPages: MetadataRoute.Sitemap = getActiveAcademyTopics().map((topic) => ({
    url: `${baseUrl}/akademi/${topic.slug}`,
    lastModified: staticLastMod,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  // Özel Yüksek Hacimli BIST Hisse Listeleri (/varlik/liste/[slug])
  const bistListPages: MetadataRoute.Sitemap = SEO_BIST_LISTS.map((list) => ({
    url: `${baseUrl}/varlik/liste/${list.slug}`,
    lastModified: dailyMarketLastMod,
    changeFrequency: 'daily',
    priority: 0.92,
  }));

  // 22 Ana BIST Sektör Bilanço Karşılaştırma Sayfası (/varlik/sektor/[slug])
  const sectorPages: MetadataRoute.Sitemap = SEO_SECTOR_DEFINITIONS.map((sector) => ({
    url: `${baseUrl}/varlik/sektor/${sector.slug}`,
    lastModified: bilancoLastMod,
    changeFrequency: 'weekly',
    priority: 0.88,
  }));

  const bilancoSymbolSet = new Set<string>(
    manifest ? manifest.stocks.map((s) => s.s.toUpperCase()) : []
  );

  // BIST Hisse Özet Sayfaları (/varlik/[symbol])
  const stockPages: MetadataRoute.Sitemap = SEO_PUBLIC_STOCK_SYMBOLS.map((symbol) => ({
    url: `${baseUrl}/varlik/${symbol}`,
    lastModified: bilancoSymbolSet.has(symbol)
      ? getSymbolBilancoLastModified(symbol, bilancoLastMod)
      : staticLastMod,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  // BIST Resmi Bilanço & Mali Tablo Sayfaları (/varlik/[symbol]/bilanco) — yalnızca gerçek bilanço verisi bulunan şirketler
  const bilancoPages: MetadataRoute.Sitemap = (
    manifest
      ? manifest.stocks.map((s) => s.s.toUpperCase())
      : SEO_PUBLIC_STOCK_SYMBOLS.filter((s) => !isNonCorporateInstrument(s))
  )
    .filter((symbol) => !isNonCorporateInstrument(symbol))
    .map((symbol) => ({
      url: `${baseUrl}/varlik/${symbol}/bilanco`,
      lastModified: getSymbolBilancoLastModified(symbol, bilancoLastMod),
      changeFrequency: 'weekly',
      priority: 0.85,
    }));

  const corporateSymbols = (
    manifest
      ? manifest.stocks.map((s) => s.s.toUpperCase())
      : SEO_PUBLIC_STOCK_SYMBOLS.filter((s) => !isNonCorporateInstrument(s))
  ).filter((symbol) => !isNonCorporateInstrument(symbol));

  // BIST Temettü, Ortaklık Yapısı ve Sektör Rakipleri Sayfaları
  const temettuPages: MetadataRoute.Sitemap = corporateSymbols.map((symbol) => ({
    url: `${baseUrl}/varlik/${symbol}/temettu`,
    lastModified: staticLastMod,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const ortaklikPages: MetadataRoute.Sitemap = corporateSymbols.map((symbol) => ({
    url: `${baseUrl}/varlik/${symbol}/ortaklik`,
    lastModified: staticLastMod,
    changeFrequency: 'monthly',
    priority: 0.75,
  }));

  const rakiplerPages: MetadataRoute.Sitemap = corporateSymbols.map((symbol) => ({
    url: `${baseUrl}/varlik/${symbol}/rakipler`,
    lastModified: staticLastMod,
    changeFrequency: 'weekly',
    priority: 0.78,
  }));

  const kapPages: MetadataRoute.Sitemap = corporateSymbols.map((symbol) => ({
    url: `${baseUrl}/varlik/${symbol}/kap`,
    lastModified: dailyMarketLastMod,
    changeFrequency: 'daily',
    priority: 0.82,
  }));

  return [
    ...staticPages,
    ...bistListPages,
    ...academyPages,
    ...sectorPages,
    ...stockPages,
    ...bilancoPages,
    ...temettuPages,
    ...ortaklikPages,
    ...rakiplerPages,
    ...kapPages,
  ];
}
