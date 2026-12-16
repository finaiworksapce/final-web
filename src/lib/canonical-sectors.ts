/**
 * FinAI Canonical BIST Sector Taxonomy — Single Source of Truth (SSOT)
 *
 * Sitedeki TÜM ekranlar (Hisseler tarayıcı filtresi, Sektörler 20 modüllü sayfa,
 * /varlik/sektor/[slug] sayfaları, Hisse Detay > Sektör & Rakipler ve Önemli Rasyolar pop-up'ı)
 * bu tek merkezi sektör kataloğunu kullanır.
 */

import type { SectorCategory } from "@/types/financials";
import { sectorMapping } from "@/data/sectorMapping";

export interface CanonicalSectorDef {
  slug: string;
  name: string;
  category: SectorCategory;
  displayTitle: string;
  description: string;
  legacySlugs?: string[];
}

export const CANONICAL_SECTORS: readonly CanonicalSectorDef[] = [
  {
    slug: "banka",
    name: "Bankacılık",
    category: "BANK",
    displayTitle: "Bankacılık Sektörü Hisseleri ve Bilançoları",
    description: "Borsa İstanbul bankacılık sektörü şirketlerinin son çeyrek faiz gelirleri, net dönem kârları, aktif büyüklükleri ve özkaynak karşılaştırmaları."
  },
  {
    slug: "sigortacilik",
    name: "Sigortacılık",
    category: "INSURANCE",
    displayTitle: "Sigortacılık Sektörü Hisseleri ve Bilançoları",
    description: "Borsa İstanbul sigorta ve emeklilik şirketlerinin prim üretimi, net kâr ve özkaynak kârlılığı karşılaştırmaları."
  },
  {
    slug: "araci-kurum-ve-finans",
    name: "Aracı Kurum & Finans",
    category: "HOLDING",
    displayTitle: "Aracı Kurum ve Finansal Hizmetler Hisseleri",
    description: "Borsa İstanbul aracı kurum, faktoring, finansal kiralama, tasarruf finansman ve yatırım ortaklıkları.",
    legacySlugs: ["finans"]
  },
  {
    slug: "holding",
    name: "Holding & Yatırım",
    category: "HOLDING",
    displayTitle: "Holding Hisseleri ve Bilançoları",
    description: "BIST holding şirketlerinin son çeyrek satış gelirleri, konsolide net kârları ve özkaynak büyüklükleri."
  },
  {
    slug: "elektrik",
    name: "Enerji & Elektrik",
    category: "ENERGY",
    displayTitle: "Enerji ve Elektrik Sektörü Hisseleri Bilançoları",
    description: "Borsa İstanbul enerji, rafineri, doğalgaz ve yenilenebilir elektrik şirketlerinin güncel bilanço ve çarpan analizi."
  },
  {
    slug: "gayrimenkul-yatirim-ortakligi",
    name: "GYO & Gayrimenkul",
    category: "REIT",
    displayTitle: "GYO ve Gayrimenkul Hisseleri Bilançoları",
    description: "Borsa İstanbul Gayrimenkul Yatırım Ortaklığı (GYO) ve gayrimenkul geliştirme şirketlerinin aktif ve özkaynak karşılaştırması.",
    legacySlugs: ["gayrimenkul"]
  },
  {
    slug: "otomotiv",
    name: "Otomotiv & Yan Sanayi",
    category: "AUTOMOTIVE",
    displayTitle: "Otomotiv ve Yan Sanayi Hisseleri Bilançoları",
    description: "Borsa İstanbul otomotiv üreticileri, traktör, lastik ve otomotiv yan sanayi şirketlerinin finansal performansı."
  },
  {
    slug: "bilisim",
    name: "Teknoloji & Bilişim",
    category: "TECHNOLOGY",
    displayTitle: "Teknoloji, Savunma ve Bilişim Hisseleri Bilançoları",
    description: "Borsa İstanbul yazılım, bilişim, savunma elektroniği ve teknoloji şirketlerinin güncel bilanço ve büyüme sonuçları.",
    legacySlugs: ["teknoloji"]
  },
  {
    slug: "iletisim",
    name: "İletişim & Telekom",
    category: "TELECOM",
    displayTitle: "İletişim ve Telekomünikasyon Hisseleri Bilançoları",
    description: "Borsa İstanbul iletişim ve telekomünikasyon operatörlerinin gelir, FAVÖK ve net kâr performansı."
  },
  {
    slug: "ulastirma",
    name: "Ulaştırma & Havacılık",
    category: "TRANSPORTATION",
    displayTitle: "Ulaştırma ve Havacılık Hisseleri Bilançoları",
    description: "Borsa İstanbul havacılık, liman işletmeciliği ve lojistik şirketlerinin güncel bilanço ve kârlılık karşılaştırması."
  },
  {
    slug: "gida",
    name: "Gıda & İçecek",
    category: "FOOD",
    displayTitle: "Gıda ve İçecek Sektörü Hisseleri Bilançoları",
    description: "BIST gıda, içecek ve tarım ürünleri şirketlerinin son çeyrek satış büyümesi, net dönem kârı ve bilanço verileri."
  },
  {
    slug: "ticaret",
    name: "Perakende & Ticaret",
    category: "RETAIL",
    displayTitle: "Perakende ve Ticaret Hisseleri Bilançoları",
    description: "BIST gıda perakendeciliği, giyim perakendesi ve ticaret şirketlerinin satış gelirleri ve kâr marjları."
  },
  {
    slug: "insaat",
    name: "İnşaat & Çimento",
    category: "CONSTRUCTION",
    displayTitle: "İnşaat, Taahhüt ve Çimento Hisseleri Bilançoları",
    description: "Borsa İstanbul inşaat, taahhüt, çimento, seramik ve yapı malzemeleri şirketlerinin finansal karşılaştırması.",
    legacySlugs: ["tas-toprak-cimento"]
  },
  {
    slug: "metal-ana",
    name: "Demir-Çelik & Metal",
    category: "INDUSTRIAL",
    displayTitle: "Demir-Çelik ve Metal Ana Sanayi Hisseleri Bilançoları",
    description: "Borsa İstanbul demir-çelik, boru ve metal ana sanayi şirketlerinin güncel bilanço, ciro ve net kâr sonuçları."
  },
  {
    slug: "madencilik",
    name: "Madencilik",
    category: "INDUSTRIAL",
    displayTitle: "Madencilik Sektörü Hisseleri ve Bilançoları",
    description: "BIST madencilik ve değerli metal şirketlerinin güncel satış, net kâr ve özkaynak verileri."
  },
  {
    slug: "saglik",
    name: "Sağlık & İlaç",
    category: "HEALTHCARE",
    displayTitle: "Sağlık ve İlaç Sektörü Hisseleri Bilançoları",
    description: "Borsa İstanbul hastane, ilaç ve medikal teknoloji şirketlerinin güncel bilanço ve büyüme analizleri."
  },
  {
    slug: "tekstil",
    name: "Tekstil & Giyim",
    category: "INDUSTRIAL",
    displayTitle: "Tekstil ve Giyim Sektörü Hisseleri Bilançoları",
    description: "BIST tekstil, iplik, dokuma ve hazır giyim şirketlerinin son dönem ciro, net kâr ve bilanço büyüklükleri."
  },
  {
    slug: "turizm",
    name: "Turizm & Konaklama",
    category: "INDUSTRIAL",
    displayTitle: "Turizm Sektörü Hisseleri ve Bilançoları",
    description: "Borsa İstanbul turizm, otelcilik ve konaklama şirketlerinin dönemlik bilanço ve kârlılık sonuçları."
  },
  {
    slug: "spor",
    name: "Spor",
    category: "INDUSTRIAL",
    displayTitle: "Spor Kulüpleri Hisseleri ve Bilançoları",
    description: "Borsa İstanbul spor kulübü şirketlerinin güncel bilanço, gelir tablosu ve özkaynak verileri."
  },
  {
    slug: "hizmetler",
    name: "Hizmetler",
    category: "INDUSTRIAL",
    displayTitle: "Hizmetler Sektörü Hisseleri ve Bilançoları",
    description: "Borsa İstanbul hizmetler sektörü şirketlerinin güncel bilanço sonuçları ve finansal karşılaştırmaları."
  },
  {
    slug: "sinai",
    name: "Sınai & Üretim",
    category: "INDUSTRIAL",
    displayTitle: "Sınai (Kimya, Beyaz Eşya & Üretim) Hisseleri Bilançoları",
    description: "BIST kimya, petrokimya, beyaz eşya, kağıt, ambalaj ve genel sanayi şirketlerinin güncel mali tabloları."
  }
];

const BY_SLUG = new Map<string, CanonicalSectorDef>();
const BY_NAME = new Map<string, CanonicalSectorDef>();

for (const sec of CANONICAL_SECTORS) {
  BY_SLUG.set(sec.slug, sec);
  BY_NAME.set(sec.name.toLocaleLowerCase("tr-TR"), sec);
  if (sec.legacySlugs) {
    for (const ls of sec.legacySlugs) BY_SLUG.set(ls, sec);
  }
}

// Kesin kurumsal eşleme kümeleri (her hisse tek bir kanonik sektöre oturur)
const SET_ETF = new Set([
  "ALTIN", "APBDL", "APX30", "DMLKT", "GLDTR", "GMSTR", "ISGLK", "OPK30", "OPT25",
  "OPTGY", "OPTLR", "USDTR", "Z30KE", "ZGOLD", "ZPBDL", "ZPLIB", "ZPT10", "ZRE20", "ZSR25"
]);

const SET_BANK = new Set([
  "GARAN", "AKBNK", "YKBNK", "ISCTR", "VAKBN", "HALKB", "TSKB", "ALBRK",
  "SKBNK", "ICBCT", "QNBFK", "QNBTR", "KLNMA", "ENPRA", "ISBTR"
]);

const SET_INSURANCE = new Set([
  "ANHYT", "ANSGR", "AGESA", "AKGRT", "RAYSG", "TURSG", "GARFA", "RAYAS"
]);

const SET_BROKERAGE_FIN = new Set([
  "ISMEN", "GEDIK", "INFO", "TERA", "OSMEN", "A1CAP", "GLBMD", "SKYMD",
  "GRNYO", "VKFYO", "EUYO", "EUKYO", "ETYAT", "ATLAS", "LIDFA", "VAKFA",
  "SEKFK", "DSTKF", "SMRVA", "ISFIN", "KTLEV", "ISYAT", "MTRYO", "CRDFA",
  "ULUFA", "QTEMZ", "BRKVY", "GLCVY"
]);

const SET_GYO = new Set([
  "EKGYO", "ISGYO", "TRGYO", "OZKGY", "AKFGY", "AKSGY", "AHSGY", "AKMGY",
  "ALGYO", "ASGYO", "ATAGY", "AVGYO", "AVPGY", "AGYO", "ADGYO", "AAGYO",
  "BEGYO", "BKRGY", "DAPGM", "DZGYO", "EYGYO", "FZLGY", "HLGYO", "IDGYO",
  "KGYO", "KLGYO", "KRGYO", "KZGYO", "MRGYO", "MSGYO", "NUGYO", "PAGYO",
  "PEGYO", "PEKGY", "PSGYO", "RYGYO", "SEGYO", "SNGYO", "SRVGY", "TDGYO",
  "TRGYO", "TSGYO", "VKGYO", "VRGYO", "YGGYO", "YGYO", "ZRGYO", "TURGG"
]);

const SET_ENERGY = new Set([
  "TUPRS", "AKSEN", "ASTOR", "BIOEN", "GWIND", "CWENE", "EUPWR", "AYDEM", "CANTE",
  "ENJSA", "NATEN", "ESEN", "AHGAZ", "ENERY", "TATEN", "IZENR", "A1YEN", "MOGAN",
  "ENTRA", "CATES", "BESTE", "ARFYE", "ECOGR", "KLYPV", "ENDAE", "BIGEN", "ZEDUR",
  "AKENR", "AYEN", "ZOREN", "PAMEL", "AKSUE", "HUNER", "MAGEN", "CONSE", "SMRTG",
  "ODAS", "LYDYE", "KONTR", "BASGZ", "METEN", "ALFAS", "AYGAZ", "NTGAZ", "TRCAS",
  "ARASE", "AKFYE", "KARYE", "MANAS"
]);

const SET_AUTOMOTIVE = new Set([
  "FROTO", "TOASO", "TTRAK", "ASUZU", "KARSN", "DOAS", "TMSN", "BFREN",
  "JANTS", "PARSN", "DITAS", "DOKTA", "OTKAR", "BRISA", "GOODY", "EGEEN", "KORDS"
]);

const SET_TECH = new Set([
  "ASELS", "MIATK", "REEDR", "ARDYZ", "LOGO", "PATEK", "FORTE", "SDTTR", "MCARD",
  "EMPAE", "NETCD", "DOFRB", "BINBN", "ONRYT", "ALTNY", "ODINE", "AZTEK", "OBASE",
  "HTTBT", "MOBTL", "VBTYZ", "EDATA", "ATATP", "PENTA", "MTRKS", "PAPIL", "SMART",
  "KFEIN", "FONET", "KRONT", "DESPC", "KAREL", "INGRM", "DGATE", "PKART", "INDES",
  "ARENA", "LINK", "ALCTL", "ESCOM", "NETAS"
]);

const SET_TELECOM = new Set(["TCELL", "TTKOM"]);

const SET_TRANSPORT = new Set([
  "THYAO", "PGSUS", "TAVHL", "CLEBI", "GSDDE", "RYSAS", "HOROZ", "HRKET",
  "PASEU", "GRSEL", "TUREX", "BEYAZ", "LIDER", "TLMAN", "MMCAS"
]);

const SET_RETAIL = new Set([
  "BIMAS", "MGROS", "SOKM", "MAVI", "TKNSA", "CRFSA", "EBEBK", "SUWEN",
  "GMTAS", "KIMMR", "ARZUM", "VAKKO", "MEPET", "BIZIM", "ADESE", "KOTON",
  "MOPAS", "PSDTC", "TEZOL"
]);

const SET_FOOD = new Set([
  "CCOLA", "AEFES", "ULKER", "BANVT", "TATGD", "YYLGD", "SOKE", "GOLDA", "AKHAN",
  "MEYSU", "BALSU", "ARMGD", "DURKN", "CEMZY", "GUNDG", "SEGMN", "EFOR", "ALKLC",
  "OBAMS", "BORSK", "DMRGD", "OFSYM", "ATAKP", "KAYSE", "EKSUN", "GOKNR", "OZSUB",
  "KRVGD", "FADE", "AVOD", "PENGD", "KNFRT", "FRIGO", "TUKAS", "MERKO", "DARDL",
  "BESLR", "TBORG", "PINSU", "PETUN", "PNSUT", "ERSU", "OYLUM", "KRSTL", "BYDNR",
  "BIGCH", "TABGD", "KENT", "VANGD"
]);

const SET_HEALTH = new Set([
  "DEVA", "GENIL", "MPARK", "MEDTR", "ECILC", "TNZTP", "EGEPO", "ONCSM",
  "RTALB", "LKMNH", "TRILC", "ANGEN", "SELEC"
]);

const SET_CONSTRUCTION = new Set([
  "OYAKC", "CIMSA", "BUCIM", "NUHCM", "ENKAI", "BOBET", "LMKDC", "KLSER", "BIENY",
  "QUAGR", "BSOKE", "CMBTN", "AKCNS", "BTCIM", "GOLTS", "AFYON", "KONYA", "USAK",
  "BRLSM", "GESAN", "SANEL", "YAYLA", "KUYAS", "UCAYM", "AKFIS", "GLRMK", "EGSER",
  "KUTPO", "CGCAM", "BASCM", "ALBTN", "YBTAS", "CMENT", "ANELE", "EDIP", "YYAPI"
]);

const SET_MINING = new Set(["KOZAL", "KOZAA", "IPEKE", "CVKMD", "PRKME", "RUZYE", "TRALT", "TRENJ"]);
const SET_SPORT = new Set(["BJKAS", "FENER", "GSRAY", "TSPOR"]);
const SET_HOLDING_EXTRA = new Set(["USHOL"]);
const SET_TOURISM_EXTRA = new Set(["KERVN", "KSTUR", "DOCO", "AYCES", "AVTUR", "ATATR", "MAALT", "MARTI", "MERIT", "PKENT", "TEKTU", "ULAS", "ETILR"]);

export function getCanonicalSectorBySlug(slug: string): CanonicalSectorDef | null {
  return BY_SLUG.get((slug || "").toLowerCase().trim()) || null;
}

export function getCanonicalSectorByName(name: string): CanonicalSectorDef | null {
  return BY_NAME.get((name || "").toLocaleLowerCase("tr-TR").trim()) || null;
}

export function isEtfOrCertificate(rawSymbol: string): boolean {
  const sym = (rawSymbol || "").toUpperCase().replace(/\.IS$/, "").trim();
  if (SET_ETF.has(sym)) return true;
  const raw = (sectorMapping as Record<string, string>)[sym] || "";
  return raw.includes("Borsa Yatırım Fonu") || raw.includes("Sertifika");
}

export function getCanonicalSector(rawSymbol: string): CanonicalSectorDef {
  const sym = (rawSymbol || "").toUpperCase().replace(/\.IS$/, "").trim();

  if (SET_BANK.has(sym)) return BY_SLUG.get("banka")!;
  if (SET_INSURANCE.has(sym)) return BY_SLUG.get("sigortacilik")!;
  if (SET_GYO.has(sym) || sym.endsWith("GYO") || sym.endsWith("GMYO")) {
    return BY_SLUG.get("gayrimenkul-yatirim-ortakligi")!;
  }
  if (SET_BROKERAGE_FIN.has(sym)) return BY_SLUG.get("araci-kurum-ve-finans")!;
  if (SET_ENERGY.has(sym)) return BY_SLUG.get("elektrik")!;
  if (SET_AUTOMOTIVE.has(sym)) return BY_SLUG.get("otomotiv")!;
  if (SET_TECH.has(sym)) return BY_SLUG.get("bilisim")!;
  if (SET_TELECOM.has(sym)) return BY_SLUG.get("iletisim")!;
  if (SET_TRANSPORT.has(sym)) return BY_SLUG.get("ulastirma")!;
  if (SET_RETAIL.has(sym)) return BY_SLUG.get("ticaret")!;
  if (SET_FOOD.has(sym)) return BY_SLUG.get("gida")!;
  if (SET_HEALTH.has(sym)) return BY_SLUG.get("saglik")!;
  if (SET_CONSTRUCTION.has(sym)) return BY_SLUG.get("insaat")!;
  if (SET_MINING.has(sym)) return BY_SLUG.get("madencilik")!;
  if (SET_SPORT.has(sym)) return BY_SLUG.get("spor")!;
  if (SET_HOLDING_EXTRA.has(sym)) return BY_SLUG.get("holding")!;
  if (SET_TOURISM_EXTRA.has(sym)) return BY_SLUG.get("turizm")!;

  const raw = ((sectorMapping as Record<string, string>)[sym] || "").trim();
  const byDirectName = BY_NAME.get(raw.toLocaleLowerCase("tr-TR"));
  if (byDirectName) return byDirectName;

  const lower = raw.toLocaleLowerCase("tr-TR");
  if (lower.includes("banka")) return BY_SLUG.get("banka")!;
  if (lower.includes("sigorta")) return BY_SLUG.get("sigortacilik")!;
  if (lower.includes("holding")) return BY_SLUG.get("holding")!;
  if (lower.includes("elektrik") || lower.includes("enerji") || lower.includes("utilities")) {
    return BY_SLUG.get("elektrik")!;
  }
  if (lower.includes("gayrimenkul") || lower.includes("gyo")) {
    return BY_SLUG.get("gayrimenkul-yatirim-ortakligi")!;
  }
  if (lower.includes("otomotiv")) return BY_SLUG.get("otomotiv")!;
  if (lower.includes("bilişim") || lower.includes("teknoloji") || lower.includes("technology")) {
    return BY_SLUG.get("bilisim")!;
  }
  if (lower.includes("iletişim") || lower.includes("telekom")) return BY_SLUG.get("iletisim")!;
  if (lower.includes("ulaştırma") || lower.includes("transport")) return BY_SLUG.get("ulastirma")!;
  if (lower.includes("gıda") || lower.includes("consumer non-durables")) return BY_SLUG.get("gida")!;
  if (lower.includes("ticaret") || lower.includes("perakende")) return BY_SLUG.get("ticaret")!;
  if (lower.includes("inşaat") || lower.includes("çimento") || lower.includes("non-energy minerals")) {
    return BY_SLUG.get("insaat")!;
  }
  if (lower.includes("metal")) return BY_SLUG.get("metal-ana")!;
  if (lower.includes("maden")) return BY_SLUG.get("madencilik")!;
  if (lower.includes("sağlık") || lower.includes("health")) return BY_SLUG.get("saglik")!;
  if (lower.includes("tekstil") || lower.includes("consumer durables")) return BY_SLUG.get("tekstil")!;
  if (lower.includes("turizm") || lower.includes("consumer services")) return BY_SLUG.get("turizm")!;
  if (lower.includes("spor")) return BY_SLUG.get("spor")!;
  if (lower.includes("aracı") || lower.includes("finans") || lower.includes("miscellaneous")) {
    return BY_SLUG.get("araci-kurum-ve-finans")!;
  }
  if (lower.includes("hizmet") || lower.includes("commercial services") || lower.includes("industrial services")) {
    return BY_SLUG.get("hizmetler")!;
  }
  return BY_SLUG.get("sinai")!;
}

export function getAllSymbolsInCanonicalSector(slug: string): string[] {
  const target = getCanonicalSectorBySlug(slug);
  if (!target) return [];
  const list: string[] = [];
  for (const sym of Object.keys(sectorMapping)) {
    if (isEtfOrCertificate(sym)) continue;
    if (getCanonicalSector(sym).slug === target.slug) {
      list.push(sym);
    }
  }
  return list.sort();
}
