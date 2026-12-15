import { MetadataRoute } from 'next';
import { SEO_PUBLIC_STOCK_SYMBOLS } from '@/lib/seo-public-stock-symbols';
import {
  SEO_SECTOR_DEFINITIONS,
  getSymbolBilancoLastModified,
  isNonCorporateInstrument,
  loadBilancoManifestSync,
} from '@/lib/seo-bilanco-helper';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://www.finai.net.tr';
  const manifest = loadBilancoManifestSync();

  // Gerçek bilanço arşiv güncelleme tarihi (Google yapay olarak her istekte değişen new Date() değerini yok sayar)
  const bilancoLastMod = manifest?.generatedAt
    ? new Date(manifest.generatedAt)
    : new Date('2026-12-03T12:00:00.000Z');
  const staticLastMod = new Date('2026-12-15T12:00:00.000Z');

  // Ana Sayfa, Hub ve Yalnızca İndekslenebilir Statik Sayfalar (/legal/* noindex olduğu için hariç)
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified: staticLastMod, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/varlik`, lastModified: bilancoLastMod, changeFrequency: 'daily', priority: 0.95 },
    { url: `${baseUrl}/haberler/bilanco`, lastModified: bilancoLastMod, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/haberler`, lastModified: staticLastMod, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/haberler/ekonomi`, lastModified: staticLastMod, changeFrequency: 'daily', priority: 0.7 },
    { url: `${baseUrl}/haberler/temettu`, lastModified: staticLastMod, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/haberler/halka-arz`, lastModified: staticLastMod, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/about`, lastModified: staticLastMod, changeFrequency: 'monthly', priority: 0.5 },
  ];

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

  return [...staticPages, ...sectorPages, ...stockPages, ...bilancoPages];
}
