import bundledHubSummary from "@/data/bilanco-hub-summary.json";
import { getCanonicalSector, isEtfOrCertificate } from "@/lib/canonical-sectors";
import { SEO_STOCK_NAMES, isNonCorporateInstrument } from "@/lib/seo-bilanco-helper";

export type BistListSlug =
  | "bist-30"
  | "bist-100"
  | "temettu-25"
  | "en-ucuz-hisseler"
  | "bedelsiz-potansiyeli";

export interface BistListFaq {
  question: string;
  answer: string;
}

export interface BistListDefinition {
  slug: BistListSlug;
  shortLabel: string;
  badge: string;
  h1: string;
  subtitle: string;
  seoTitle: string;
  seoDescription: string;
  highlightColumnLabel: string;
  methodologyNote: string;
  faqs: BistListFaq[];
}

export interface BistListStockRow {
  symbol: string;
  name: string;
  sectorName: string;
  sectorSlug: string;
  price: number | null;
  change1D: number | null;
  perf1Y: number | null;
  marketCap: number | null;
  pe: number | null;
  pb: number | null;
  dividendYield: number | null;
  roe: number | null;
  netProfit: number | null;
  equity: number | null;
  paidCapital: number | null;
  bedelsizPotentialPct: number | null;
  latestPeriod: string | null;
}

export interface BistListPageData {
  definition: BistListDefinition;
  stocks: BistListStockRow[];
  totalMarketCap: number;
  avgPE: number | null;
  avgPB: number | null;
  avgDividendYield: number | null;
  advancingCount: number;
  decliningCount: number;
  updatedAtIso: string;
}

export const BIST_30_SYMBOLS: readonly string[] = [
  "AKBNK",
  "ALARK",
  "ASELS",
  "ASTOR",
  "BIMAS",
  "BRSAN",
  "DOAS",
  "EKGYO",
  "ENKAI",
  "EREGL",
  "FROTO",
  "GARAN",
  "GUBRF",
  "HEKTS",
  "ISCTR",
  "KCHOL",
  "KONTR",
  "KOZAL",
  "KRDMD",
  "MGROS",
  "OYAKC",
  "PETKM",
  "PGSUS",
  "SAHOL",
  "SASA",
  "SISE",
  "TCELL",
  "THYAO",
  "TOASO",
  "TUPRS",
  "YKBNK",
];

export const BIST_TEMETTU_25_CORE: readonly string[] = [
  "AKBNK",
  "AKCNS",
  "AKGRT",
  "AKSA",
  "ALARK",
  "ANHYT",
  "ASELS",
  "AYGAZ",
  "BIMAS",
  "BRISA",
  "CCOLA",
  "CIMSA",
  "DOAS",
  "DOHOL",
  "EGEEN",
  "ENJSA",
  "EREGL",
  "FROTO",
  "GARAN",
  "ISCTR",
  "ISMEN",
  "KCHOL",
  "MGROS",
  "NTGAZ",
  "NUHCM",
  "OYAKC",
  "SAHOL",
  "SISE",
  "TCELL",
  "TOASO",
  "TTRAK",
  "TUPRS",
  "TURSG",
  "VESBE",
  "YKBNK",
];

export const SEO_BIST_LISTS: readonly BistListDefinition[] = [
  {
    slug: "bist-30",
    shortLabel: "BIST 30",
    badge: "Borsa İstanbul Ana Endeks",
    h1: "BIST 30 Hisseleri (2027) — Canlı Fiyatlar, Çarpanlar ve Bilançolar",
    subtitle:
      "Borsa İstanbul'da piyasa değeri ve işlem hacmi en yüksek 30 lokomotif şirketin canlı fiyatları, F/K ve PD/DD oranları ile güncel bilanço özetleri.",
    seoTitle: "BIST 30 Hisseleri 2027: Canlı Fiyatlar, F/K, PD/DD ve Bilançolar",
    seoDescription:
      "2027 BIST 30 hisseleri tam listesi. Borsa İstanbul'un en büyük 30 şirketinin canlı fiyatları, günlük değişimi, F/K, PD/DD oranları ve resmi bilanço verileri tek ekranda.",
    highlightColumnLabel: "Piyasa Değeri",
    methodologyNote:
      "BIST 30 endeksi; Borsa İstanbul Yıldız Pazar'da işlem gören, fiili dolaşımdaki piyasa değeri ve günlük ortalama işlem hacmi en yüksek 30 şirketten oluşur.",
    faqs: [
      {
        question: "BIST 30 hisseleri hangileridir ve nasıl belirlenir?",
        answer:
          "BIST 30 endeksindeki şirketler; Borsa İstanbul tarafından üçer aylık dönemlerde fiili dolaşımdaki payların piyasa değeri ve günlük ortalama işlem hacmi kriterlerine göre belirlenir.",
      },
      {
        question: "BIST 30 hisselerinin güncel bilançolarına nereden bakabilirim?",
        answer:
          "Listede yer alan herhangi bir şirketin 'Bilanço' bağlantısına tıklayarak 2020'den bugüne tüm çeyreklik bilanço, gelir tablosu ve nakit akışı kalemlerini ücretsiz inceleyebilirsiniz.",
      },
      {
        question: "BIST 30 ile BIST 100 arasındaki fark nedir?",
        answer:
          "BIST 30 en yüksek likidite ve piyasa değerine sahip 30 dev şirketi kapsarken, BIST 100 endeksi bu 30 şirketle birlikte orta ve büyük ölçekli toplam 100 şirketi içerir.",
      },
    ],
  },
  {
    slug: "bist-100",
    shortLabel: "BIST 100",
    badge: "Borsa İstanbul Gösterge Endeks",
    h1: "BIST 100 Hisseleri (2027) — Tam Liste, Canlı Fiyatlar ve Çarpanlar",
    subtitle:
      "Borsa İstanbul'un ana gösterge endeksinde öne çıkan en büyük 100 şirketin canlı seans verileri, değerleme çarpanları ve bilanço bağlantıları.",
    seoTitle: "BIST 100 Hisseleri 2027: Tam Liste, Canlı Fiyatlar ve F/K Oranları",
    seoDescription:
      "2027 BIST 100 hisseleri tam listesi. Piyasa değerine göre sıralı 100 Borsa İstanbul şirketinin canlı fiyatları, yıllık getirisi, F/K, PD/DD ve bilanço analizleri.",
    highlightColumnLabel: "Piyasa Değeri",
    methodologyNote:
      "Liste, Borsa İstanbul'da işlem gören şirketlerin güncel piyasa değeri sıralamasına göre en büyük 100 şirketi (BYF ve sertifikalar hariç) canlı verilerle derler.",
    faqs: [
      {
        question: "BIST 100 endeksi neyi ifade eder?",
        answer:
          "BIST 100 (XU100), Borsa İstanbul'da işlem gören en yüksek piyasa değerine ve işlem hacmine sahip 100 şirketin performansını ölçen temel piyasa göstergesidir.",
      },
      {
        question: "BIST 100 listesindeki şirketler ne sıklıkla güncellenir?",
        answer:
          "Borsa İstanbul endeks kapsamını yılda 4 kez (Ocak, Nisan, Temmuz, Ekim) gözden geçirir. FinAI üzerindeki fiyat, piyasa değeri ve çarpan verileri ise gün içinde düzenli olarak yenilenir.",
      },
      {
        question: "BIST 100 hisselerinde temettü ve ortaklık bilgisi nasıl görülür?",
        answer:
          "Tablodaki herhangi bir şirketin adına tıklayarak canlı grafik, bilanço, temettü geçmişi, yabancı oranı ve sektör rakipleri sayfalarına tek tıkla geçebilirsiniz.",
      },
    ],
  },
  {
    slug: "temettu-25",
    shortLabel: "Temettü 25",
    badge: "Düzenli Nakit Temettü",
    h1: "BIST Temettü 25 Hisseleri (2027) — En Yüksek Temettü Verimli Şirketler",
    subtitle:
      "Düzenli kâr payı dağıtan ve temettü verimi en yüksek 25 Borsa İstanbul şirketinin güncel temettü verimleri, çarpanları ve ödeme geçmişleri.",
    seoTitle: "BIST Temettü 25 Hisseleri 2027: En Yüksek Temettü Veren Hisseler",
    seoDescription:
      "2027 BIST Temettü 25 hisseleri ve en yüksek temettü verimine sahip Borsa İstanbul şirketleri. Güncel temettü verimi %, F/K oranları ve geçmiş temettü ödemeleri.",
    highlightColumnLabel: "Temettü Verimi",
    methodologyNote:
      "Sıralama, güncel nakit temettü verimi (%0'dan büyük) ve düzenli temettü dağıtım geçmişi bulunan BIST şirketleri esas alınarak bilgilendirme amaçlı hazırlanmıştır.",
    faqs: [
      {
        question: "BIST Temettü 25 endeksi nedir?",
        answer:
          "BIST Temettü 25 endeksi; son 3 yılda düzenli nakit temettü dağıtan şirketler arasından temettü verimi ve piyasa değeri en yüksek 25 Borsa İstanbul şirketini bir araya getirir.",
      },
      {
        question: "Temettü verimi tek başına yatırım kararı için yeterli midir?",
        answer:
          "Hayır. Yüksek temettü veriminin sürdürülebilir olması için şirketin kâr dağıtma oranı, nakit akışı, özsermaye kârlılığı ve borçluluk yapısı birlikte incelenmelidir.",
      },
      {
        question: "2027 yılında yaklaşan temettü tarihlerini nereden görebilirim?",
        answer:
          "Kesinleşen ve yönetim kurulu teklif aşamasındaki tüm nakit kâr payı tarihlerini FinAI Temettü Takvimi sayfasından anlık olarak takip edebilirsiniz.",
      },
    ],
  },
  {
    slug: "en-ucuz-hisseler",
    shortLabel: "En Ucuz Hisseler",
    badge: "Düşük F/K & PD/DD Tarama",
    h1: "En Ucuz BIST Hisseleri (2027) — En Düşük F/K ve PD/DD Oranlı Şirketler",
    subtitle:
      "Kâr açıklayan Borsa İstanbul şirketleri arasında fiyat/kazanç (F/K) ve piyasa değeri/defter değeri (PD/DD) çarpanlarına göre en iskontolu görünen 30 hisse.",
    seoTitle: "En Ucuz BIST Hisseleri 2027: En Düşük F/K ve PD/DD Oranlı Şirketler",
    seoDescription:
      "2027 yılı en düşük F/K ve PD/DD oranına sahip ucuz BIST hisseleri listesi. Kâr üreten iskontolu Borsa İstanbul şirketlerinin canlı çarpanları ve bilançoları.",
    highlightColumnLabel: "F/K Oranı",
    methodologyNote:
      "Yalnızca pozitif net kâr üreten, F/K oranı 1,5x ile 15x aralığında ve PD/DD oranı pozitif olan BIST şirketleri en düşük F/K'dan başlayarak sıralanmıştır. Yatırım tavsiyesi değildir.",
    faqs: [
      {
        question: "Bir hissenin ucuz olduğu F/K ve PD/DD ile nasıl anlaşılır?",
        answer:
          "F/K (Fiyat/Kazanç) şirketin yıllık net kârının kaç katından işlem gördüğünü, PD/DD ise özsermayesinin kaç katından fiyatlandığını gösterir. Çarpanların mutlaka aynı sektördeki rakiplerle kıyaslanması gerekir.",
      },
      {
        question: "Çok düşük F/K oranı her zaman fırsat mıdır?",
        answer:
          "Hayır. Tek seferlik gayrimenkul değerleme kazancı veya geçici kâr artışı F/K oranını yapay olarak düşürebilir. Bu nedenle esas faaliyet kârı ve nakit akışı mutlaka bilanço sayfasından kontrol edilmelidir.",
      },
      {
        question: "Sektör ortalamasına göre iskontolu hisseleri nasıl karşılaştırabilirim?",
        answer:
          "Her şirketin 'Rakipler' sayfasında o şirketin F/K, PD/DD ve kârlılık oranlarını kendi sektör medyanı ile yan yana görebilirsiniz.",
      },
    ],
  },
  {
    slug: "bedelsiz-potansiyeli",
    shortLabel: "Bedelsiz Potansiyeli",
    badge: "Özsermaye / Sermaye Gücü",
    h1: "Bedelsiz Potansiyeli En Yüksek Hisseler (2027) — Özsermaye Sıralaması",
    subtitle:
      "Ödenmiş sermayesine kıyasla özsermaye ve yedek akçe birikimi en yüksek olan Borsa İstanbul şirketlerinin güncel bedelsiz potansiyeli tablosu.",
    seoTitle: "Bedelsiz Potansiyeli En Yüksek Hisseler 2027: Güncel Liste ve Oranlar",
    seoDescription:
      "2027 bedelsiz sermaye artırımı potansiyeli en yüksek BIST hisseleri. Özsermaye / ödenmiş sermaye oranına göre sıralı şirketler, güncel fiyatlar ve bilanço detayları.",
    highlightColumnLabel: "Bedelsiz Potansiyeli",
    methodologyNote:
      "Bedelsiz potansiyeli, resmi bilançodaki son dönem özsermayenin ödenmiş sermayeye oranı baz alınarak [(Özsermaye − Ödenmiş Sermaye) / Ödenmiş Sermaye × 100] formülüyle hesaplanır. Şirketin bedelsiz karar alacağı garantisi vermez, yalnızca bilgilendirme amaçlıdır.",
    faqs: [
      {
        question: "Bedelsiz sermaye artırımı potansiyeli nasıl hesaplanır?",
        answer:
          "Şirketin iç kaynaklarını yansıtan toplam özsermayesinden ödenmiş sermayesi çıkarılır ve ödenmiş sermayeye bölünerek yüzdesel potansiyel bulunur. Özsermayesi ödenmiş sermayesinin çok üzerinde olan şirketlerin teorik bedelsiz kapasitesi daha yüksektir.",
      },
      {
        question: "Bedelsiz potansiyeli yüksek olan her şirket bölünme yapar mı?",
        answer:
          "Hayır. Bedelsiz sermaye artırımı tamamen şirket yönetim kurulunun kararına ve SPK onayına bağlıdır. Yüksek potansiyel yalnızca şirketin güçlü iç kaynak birikimine sahip olduğunu gösterir.",
      },
      {
        question: "Onaylanan ve bekleyen bedelsiz başvurularını nereden takip edebilirim?",
        answer:
          "SPK'ya başvurusu yapılan ve onaylanan tüm güncel bedelsiz/bedelli kararlarını FinAI Sermaye Artırımı Takvimi sayfasından canlı takip edebilirsiniz.",
      },
    ],
  },
];

export function getBistListDefinition(slug: string): BistListDefinition | null {
  return SEO_BIST_LISTS.find((item) => item.slug === slug) ?? null;
}

const TV_LIST_COLUMNS = [
  "name", // 0
  "description", // 1
  "close", // 2
  "change", // 3 (1D %)
  "Perf.Y", // 4 (1Y %)
  "market_cap_basic", // 5
  "price_earnings_ttm", // 6
  "price_book_fq", // 7
  "dividends_yield_current", // 8
  "return_on_equity", // 9
  "total_shares_outstanding_fundamental", // 10 (Ödenmiş sermaye TL karşılığı)
];

interface HubSummaryRow {
  symbol: string;
  sector?: string;
  latestPeriod?: string;
  netProfit?: number | null;
  equity?: number | null;
}

let cachedUniverse: { ts: number; rows: BistListStockRow[] } | null = null;
const UNIVERSE_TTL_MS = 5 * 60 * 1000;

function toNum(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function buildHubMap(): Map<string, HubSummaryRow> {
  const map = new Map<string, HubSummaryRow>();
  const rows = ((bundledHubSummary as { rows?: HubSummaryRow[] })?.rows || []);
  for (const r of rows) {
    if (r?.symbol) {
      map.set(r.symbol.toUpperCase(), r);
    }
  }
  return map;
}

async function getBistUniverse(): Promise<BistListStockRow[]> {
  const now = Date.now();
  if (cachedUniverse && now - cachedUniverse.ts < UNIVERSE_TTL_MS) {
    return cachedUniverse.rows;
  }

  const hubMap = buildHubMap();
  let tvRows: Array<{ s?: string; d?: unknown[] }> = [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch("https://scanner.tradingview.com/turkey/scan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) FinAI/2.0",
      },
      body: JSON.stringify({
        filter: [
          { left: "exchange", operation: "equal", right: "BIST" },
          { left: "type", operation: "in_range", right: ["stock", "dr"] },
        ],
        options: { lang: "tr" },
        markets: ["turkey"],
        symbols: { query: { types: [] }, tickers: [] },
        columns: TV_LIST_COLUMNS,
        sort: { sortBy: "market_cap_basic", sortOrder: "desc" },
        range: [0, 750],
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as { data?: Array<{ s?: string; d?: unknown[] }> };
      if (Array.isArray(json?.data)) {
        tvRows = json.data;
      }
    }
  } catch {
    // Graceful fallback to bundled bilanco-hub-summary below
  }

  const result: BistListStockRow[] = [];
  const seen = new Set<string>();

  for (const item of tvRows) {
    const d = item.d || [];
    const rawSym = String(d[0] || item.s?.replace("BIST:", "") || "")
      .toUpperCase()
      .trim();
    if (!rawSym || seen.has(rawSym)) continue;
    if (isEtfOrCertificate(rawSym) || isNonCorporateInstrument(rawSym)) continue;
    seen.add(rawSym);

    const hub = hubMap.get(rawSym);
    const canonical = getCanonicalSector(rawSym);
    const equity = toNum(hub?.equity);
    const paidCapital = toNum(d[10]);
    const bedelsizPotentialPct =
      equity !== null &&
      paidCapital !== null &&
      paidCapital > 1_000_000 &&
      equity > paidCapital
        ? ((equity - paidCapital) / paidCapital) * 100
        : null;

    result.push({
      symbol: rawSym,
      name: SEO_STOCK_NAMES[rawSym] || String(d[1] || rawSym),
      sectorName: canonical.name,
      sectorSlug: canonical.slug,
      price: toNum(d[2]),
      change1D: toNum(d[3]),
      perf1Y: toNum(d[4]),
      marketCap: toNum(d[5]),
      pe: toNum(d[6]),
      pb: toNum(d[7]),
      dividendYield: toNum(d[8]),
      roe: toNum(d[9]),
      netProfit: toNum(hub?.netProfit),
      equity,
      paidCapital,
      bedelsizPotentialPct,
      latestPeriod: hub?.latestPeriod || null,
    });
  }

  // Fallback if TradingView fetch returned empty
  if (result.length === 0) {
    for (const [symbol, hub] of hubMap.entries()) {
      if (isEtfOrCertificate(symbol) || isNonCorporateInstrument(symbol)) continue;
      const canonical = getCanonicalSector(symbol);
      result.push({
        symbol,
        name: SEO_STOCK_NAMES[symbol] || `${symbol} A.Ş.`,
        sectorName: canonical.name,
        sectorSlug: canonical.slug,
        price: null,
        change1D: null,
        perf1Y: null,
        marketCap: null,
        pe: null,
        pb: null,
        dividendYield: null,
        roe: null,
        netProfit: toNum(hub.netProfit),
        equity: toNum(hub.equity),
        paidCapital: null,
        bedelsizPotentialPct: null,
        latestPeriod: hub.latestPeriod || null,
      });
    }
  }

  // Only cache when live TradingView scan succeeded so fallback never poisons the cache
  if (tvRows.length > 0 && result.length > 0) {
    cachedUniverse = { ts: now, rows: result };
  }
  return result;
}

function avgFiltered(values: Array<number | null>, min: number, max: number): number | null {
  const valid = values.filter(
    (v): v is number => v !== null && Number.isFinite(v) && v >= min && v <= max
  );
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

export async function getBistListPageData(
  slug: BistListSlug
): Promise<BistListPageData | null> {
  const definition = getBistListDefinition(slug);
  if (!definition) return null;

  const universe = await getBistUniverse();
  let selected: BistListStockRow[] = [];

  if (slug === "bist-30") {
    const set30 = new Set(BIST_30_SYMBOLS);
    selected = universe
      .filter((s) => set30.has(s.symbol))
      .sort((a, b) => (b.marketCap || 0) - (a.marketCap || 0))
      .slice(0, 30);
  } else if (slug === "bist-100") {
    selected = [...universe]
      .sort((a, b) => (b.marketCap || 0) - (a.marketCap || 0))
      .slice(0, 100);
  } else if (slug === "temettu-25") {
    const coreSet = new Set(BIST_TEMETTU_25_CORE);
    const payers = universe.filter(
      (s) => s.dividendYield !== null && s.dividendYield > 0.2 && s.dividendYield < 40
    );
    if (payers.length >= 25) {
      // Prioritize liquid dividend payers, sorted by yield
      const liquidPayers = payers.filter(
        (s) => (s.marketCap || 0) > 2_000_000_000 || coreSet.has(s.symbol)
      );
      selected = (liquidPayers.length >= 25 ? liquidPayers : payers)
        .sort((a, b) => (b.dividendYield || 0) - (a.dividendYield || 0))
        .slice(0, 25);
    } else {
      selected = universe
        .filter((s) => coreSet.has(s.symbol))
        .sort((a, b) => (b.dividendYield || 0) - (a.dividendYield || 0))
        .slice(0, 25);
    }
  } else if (slug === "en-ucuz-hisseler") {
    selected = universe
      .filter(
        (s) =>
          s.pe !== null &&
          s.pe >= 1.5 &&
          s.pe <= 15 &&
          s.pb !== null &&
          s.pb > 0.15 &&
          s.pb <= 5 &&
          (s.marketCap === null || s.marketCap >= 1_500_000_000) &&
          (s.netProfit === null || s.netProfit > 0)
      )
      .sort((a, b) => (a.pe || 999) - (b.pe || 999))
      .slice(0, 30);
    if (selected.length === 0) {
      selected = [...universe]
        .filter((s) => (s.netProfit || 0) > 0)
        .sort((a, b) => (b.netProfit || 0) - (a.netProfit || 0))
        .slice(0, 30);
    }
  } else if (slug === "bedelsiz-potansiyeli") {
    selected = universe
      .filter(
        (s) =>
          s.bedelsizPotentialPct !== null &&
          s.bedelsizPotentialPct >= 100 &&
          s.bedelsizPotentialPct <= 250_000 &&
          (s.equity || 0) > 500_000_000
      )
      .sort((a, b) => (b.bedelsizPotentialPct || 0) - (a.bedelsizPotentialPct || 0))
      .slice(0, 30);
    if (selected.length === 0) {
      selected = [...universe]
        .filter((s) => (s.equity || 0) > 0)
        .sort((a, b) => (b.equity || 0) - (a.equity || 0))
        .slice(0, 30);
    }
  }

  const totalMarketCap = selected.reduce((sum, s) => sum + (s.marketCap || 0), 0);
  const advancingCount = selected.filter((s) => (s.change1D || 0) > 0).length;
  const decliningCount = selected.filter((s) => (s.change1D || 0) < 0).length;

  return {
    definition,
    stocks: selected,
    totalMarketCap,
    avgPE: avgFiltered(selected.map((s) => s.pe), 0.5, 80),
    avgPB: avgFiltered(selected.map((s) => s.pb), 0.1, 30),
    avgDividendYield: avgFiltered(
      selected.map((s) => s.dividendYield),
      0.01,
      40
    ),
    advancingCount,
    decliningCount,
    updatedAtIso: new Date().toISOString(),
  };
}
