/**
 * FinAI Canonical Sector Taxonomy — Single Source of Truth
 *
 * Ekofin / KAP resmi BIST sınıflandırması (47 resmi sektör, 633 BIST hissesi).
 * Tüm FinAi sayfalarında birebir aynı sektör isimleri ve rakip evrenleri kullanılır:
 * - /varlik (Hisseler tarayıcı filtresi & ısı haritası)
 * - /sektorler (Sektörler analiz sayfası)
 * - /varlik/sektor/[slug] (SEO sektör bilanço sayfaları)
 * - /dashboard/varlik/[symbol] (Sektör & Rakipler sekmesi + Önemli Rasyolar sıralaması)
 */

import { sectorMapping } from "@/data/sectorMapping";
import type { SectorCategory } from "@/types/financials";

export interface CanonicalSectorDef {
  slug: string;
  name: string;
  category: SectorCategory;
  displayTitle: string;
  description: string;
}

export const ETF_SECTOR_LABEL = "Borsa Yatırım Fonu / Sertifika";

export const CANONICAL_SECTORS: readonly CanonicalSectorDef[] = [
  {
    "slug": "ana-metal-sanayi",
    "name": "Ana Metal Sanayi",
    "category": "INDUSTRIAL",
    "displayTitle": "Ana Metal Sanayi Hisseleri ve Bilançoları",
    "description": "Ana metal sanayi sektörü, temel metallerin üretimini ve işlenmesini kapsar. Cevherin zenginleştirilmesi, eritme, döküm, haddeleme ve mamul/yarı mamul üretimi bu alandadır."
  },
  {
    "slug": "araci-kurumlar",
    "name": "Aracı Kurumlar",
    "category": "OTHER",
    "displayTitle": "Aracı Kurumlar Hisseleri ve Bilançoları",
    "description": "Sermaye piyasalarında işlem yapma yetkisine sahip kurumları kapsar. Yatırımcılara hisse, tahvil, fon gibi ürünlerde aracılık ve yatırım hizmetleri sunar."
  },
  {
    "slug": "balikcilik-ve-su-urunleri",
    "name": "Balıkçılık ve Su Ürünleri",
    "category": "FOOD",
    "displayTitle": "Balıkçılık ve Su Ürünleri Hisseleri ve Bilançoları",
    "description": "Deniz ve tatlı su kaynaklarından su ürünlerinin avcılığı, yetiştiriciliği, işlenmesi ve pazarlanmasını kapsar."
  },
  {
    "slug": "bankalar",
    "name": "Bankalar",
    "category": "BANK",
    "displayTitle": "Bankalar Hisseleri ve Bilançoları",
    "description": "Mevduat toplama, kredi verme, ödeme sistemleri, yatırım ve diğer bankacılık hizmetlerini sağlayan finansal kuruluşları kapsar."
  },
  {
    "slug": "bilgi-hizmet-faaliyetleri",
    "name": "Bilgi Hizmet Faaliyetleri",
    "category": "INDUSTRIAL",
    "displayTitle": "Bilgi Hizmet Faaliyetleri Hisseleri ve Bilançoları",
    "description": "Veri toplama, işleme, analiz ve dağıtımını kapsayan bilgi odaklı hizmetler; araştırma, danışmanlık ve veri çözümlerini içerir."
  },
  {
    "slug": "bilisim",
    "name": "Bilişim",
    "category": "TECHNOLOGY",
    "displayTitle": "Bilişim Hisseleri ve Bilançoları",
    "description": "Yazılım, donanım, ağ ve bulut teknolojileri ile dijital hizmetlerin geliştirilmesi ve sunulmasını kapsar."
  },
  {
    "slug": "buro-yonetimi-buro-destegi-faaliyetleri",
    "name": "Büro Yönetimi, Büro Desteği Faaliyetleri",
    "category": "INDUSTRIAL",
    "displayTitle": "Büro Yönetimi, Büro Desteği Faaliyetleri Hisseleri ve Bilançoları",
    "description": "İdari destek, çağrı merkezi, temizlik, güvenlik ve diğer ofis destek hizmetlerini kapsar."
  },
  {
    "slug": "elektrik-gaz-ve-buhar",
    "name": "Elektrik, Gaz ve Buhar",
    "category": "ENERGY",
    "displayTitle": "Elektrik, Gaz ve Buhar Hisseleri ve Bilançoları",
    "description": "Elektrik ve gaz üretimi, iletimi, dağıtımı ile ısı/buhar tedariki faaliyetlerini kapsar."
  },
  {
    "slug": "finansal-kiralama-ve-faktoring-sirketleri",
    "name": "Finansal Kiralama ve Faktoring Şirketleri",
    "category": "OTHER",
    "displayTitle": "Finansal Kiralama ve Faktoring Şirketleri Hisseleri ve Bilançoları",
    "description": "Leasing (finansal kiralama) ve faktoring yoluyla işletmelere varlık finansmanı ve alacak yönetimi sağlayan kuruluşları kapsar."
  },
  {
    "slug": "finansman-sirketleri",
    "name": "Finansman Şirketleri",
    "category": "OTHER",
    "displayTitle": "Finansman Şirketleri Hisseleri ve Bilançoları",
    "description": "Tüketici ve işletmelere kredi, taksitli satış finansmanı gibi ürünler sunan banka dışı finansal kuruluşları kapsar."
  },
  {
    "slug": "gayrimenkul-faaliyetleri",
    "name": "Gayrimenkul Faaliyetleri",
    "category": "REIT",
    "displayTitle": "Gayrimenkul Faaliyetleri Hisseleri ve Bilançoları",
    "description": "Konut, iş yeri, arsa gibi taşınmazların geliştirilmesi, alım-satımı, kiralanması ve yönetimi faaliyetlerini kapsar."
  },
  {
    "slug": "gayrimenkul-yatirim-ortakliklari",
    "name": "Gayrimenkul Yatırım Ortaklıkları",
    "category": "REIT",
    "displayTitle": "Gayrimenkul Yatırım Ortaklıkları Hisseleri ve Bilançoları",
    "description": "Portföyü gayrimenkullerden oluşan, kira/sermaye kazancı odaklı halka açık yatırım şirketlerini kapsar."
  },
  {
    "slug": "gida-icecek-ve-tutun",
    "name": "Gıda, İçecek ve Tütün",
    "category": "FOOD",
    "displayTitle": "Gıda, İçecek ve Tütün Hisseleri ve Bilançoları",
    "description": "Tarımsal girdilerin işlenmesiyle gıda, içecek ve tütün ürünlerinin üretimi ve pazarlanmasını kapsar."
  },
  {
    "slug": "girisim-sermayesi-yatirim-ortakliklari",
    "name": "Girişim Sermayesi Yatırım Ortaklıkları",
    "category": "HOLDING",
    "displayTitle": "Girişim Sermayesi Yatırım Ortaklıkları Hisseleri ve Bilançoları",
    "description": "Erken/aşama şirketlere yatırım yaparak büyümelerini hedefleyen halka açık girişim sermayesi yapılarıdır."
  },
  {
    "slug": "guvenlik-ve-sorusturma-faaliyetleri",
    "name": "Güvenlik ve Soruşturma Faaliyetleri",
    "category": "INDUSTRIAL",
    "displayTitle": "Güvenlik ve Soruşturma Faaliyetleri Hisseleri ve Bilançoları",
    "description": "Özel güvenlik, alarm ve izleme, güvenlik teknolojileri ve soruşturma hizmetlerini kapsar."
  },
  {
    "slug": "holdingler-ve-yatirim-sirketleri",
    "name": "Holdingler ve Yatırım Şirketleri",
    "category": "HOLDING",
    "displayTitle": "Holdingler ve Yatırım Şirketleri Hisseleri ve Bilançoları",
    "description": "Farklı sektörlerde iştirakleri bulunan, kaynak tahsisi ve yatırım çeşitlendirmesi yapan kurumsal yapıları kapsar."
  },
  {
    "slug": "hukuk-ve-muhasebe-faaliyetleri",
    "name": "Hukuk ve Muhasebe Faaliyetleri",
    "category": "INDUSTRIAL",
    "displayTitle": "Hukuk ve Muhasebe Faaliyetleri Hisseleri ve Bilançoları",
    "description": "Avukatlık, hukuki danışmanlık, denetim, muhasebe ve mali müşavirlik hizmetlerini kapsar."
  },
  {
    "slug": "imalat",
    "name": "İmalat",
    "category": "INDUSTRIAL",
    "displayTitle": "İmalat Hisseleri ve Bilançoları",
    "description": "Ana imalat sınıfları dışında kalan özel ve çeşitli üretim faaliyetlerini kapsar."
  },
  {
    "slug": "insan-sagligi-ve-sosyal-hizmetler",
    "name": "İnsan Sağlığı ve Sosyal Hizmetler",
    "category": "HEALTHCARE",
    "displayTitle": "İnsan Sağlığı ve Sosyal Hizmetler Hisseleri ve Bilançoları",
    "description": "Hastaneler, klinikler, ilaç dışı sağlık hizmetleri ve bakım/rehabilitasyon gibi sosyal hizmet faaliyetlerini kapsar."
  },
  {
    "slug": "insaat-ve-bayindirlik-isleri",
    "name": "İnşaat ve Bayındırlık İşleri",
    "category": "CONSTRUCTION",
    "displayTitle": "İnşaat ve Bayındırlık İşleri Hisseleri ve Bilançoları",
    "description": "Konut ve ticari bina inşaatı, altyapı, yol, köprü ve kamu yapıları dâhil bayındırlık projelerini kapsar."
  },
  {
    "slug": "kagit-ve-kagit-urunleri-basim",
    "name": "Kağıt ve Kağıt Ürünleri Basım",
    "category": "INDUSTRIAL",
    "displayTitle": "Kağıt ve Kağıt Ürünleri Basım Hisseleri ve Bilançoları",
    "description": "Kâğıt/karton üretimi ile matbaa, baskı ve ilgili ambalaj-yayın faaliyetlerini kapsar."
  },
  {
    "slug": "kimya-ilac-petrol-lastik-ve-plastik",
    "name": "Kimya, İlaç, Petrol, Lastik ve Plastik",
    "category": "INDUSTRIAL",
    "displayTitle": "Kimya, İlaç, Petrol, Lastik ve Plastik Hisseleri ve Bilançoları",
    "description": "Kimyasal maddeler, ilaç, petrol türevleri, kauçuk ve plastik ürünlerinin üretimini içeren geniş sanayi alanını kapsar."
  },
  {
    "slug": "kiralama-ve-leasing-faaliyetleri",
    "name": "Kiralama ve Leasing Faaliyetleri",
    "category": "INDUSTRIAL",
    "displayTitle": "Kiralama ve Leasing Faaliyetleri Hisseleri ve Bilançoları",
    "description": "Taşınır/taşınmaz varlıkların kiralanması ve finansal leasing işlemlerini kapsar."
  },
  {
    "slug": "konaklama",
    "name": "Konaklama",
    "category": "INDUSTRIAL",
    "displayTitle": "Konaklama Hisseleri ve Bilançoları",
    "description": "Otel, pansiyon ve benzeri konaklama tesislerinin sunduğu barınma ve ilgili hizmetleri kapsar."
  },
  {
    "slug": "komur-ve-linyit-madenciligi",
    "name": "Kömür ve Linyit Madenciliği",
    "category": "INDUSTRIAL",
    "displayTitle": "Kömür ve Linyit Madenciliği Hisseleri ve Bilançoları",
    "description": "Kömür ve linyitin yer altından çıkarılması, zenginleştirilmesi ve enerji üretiminde kullanıma hazırlanmasını kapsar."
  },
  {
    "slug": "madencilik-ve-tas-ocakciligi",
    "name": "Madencilik ve Taş Ocakçılığı",
    "category": "INDUSTRIAL",
    "displayTitle": "Madencilik ve Taş Ocakçılığı Hisseleri ve Bilançoları",
    "description": "Metal dışı mineraller, taş ve inşaat hammaddelerinin çıkarılması, işlenmesi ve tedarikini kapsar."
  },
  {
    "slug": "menkul-kiymet-yatirim-ortakliklari",
    "name": "Menkul Kıymet Yatırım Ortaklıkları",
    "category": "HOLDING",
    "displayTitle": "Menkul Kıymet Yatırım Ortaklıkları Hisseleri ve Bilançoları",
    "description": "Menkul kıymet portföylerine yatırım yapan, risk dağıtımı ve profesyonel yönetim sağlayan halka açık şirketlerdir."
  },
  {
    "slug": "metal-cevheri-madenciligi",
    "name": "Metal Cevheri Madenciliği",
    "category": "INDUSTRIAL",
    "displayTitle": "Metal Cevheri Madenciliği Hisseleri ve Bilançoları",
    "description": "Demir, bakır, krom gibi metal cevherlerinin aranması, çıkarılması ve ilk işlenmesi faaliyetlerini kapsar."
  },
  {
    "slug": "metal-esya-makine-elektrikli-cihaz-ulasim-araclari",
    "name": "Metal Eşya Makine Elektrikli Cihaz Ulaşım Araçları",
    "category": "AUTOMOTIVE",
    "displayTitle": "Metal Eşya Makine Elektrikli Cihaz Ulaşım Araçları Hisseleri ve Bilançoları",
    "description": "Metal eşya, makine, elektrikli cihazlar ve motorlu ulaşım araçları ile bunların bileşenlerinin üretimini kapsar."
  },
  {
    "slug": "mimarlik-ve-muhendislik-faaliyetleri",
    "name": "Mimarlık ve Mühendislik Faaliyetleri",
    "category": "INDUSTRIAL",
    "displayTitle": "Mimarlık ve Mühendislik Faaliyetleri Hisseleri ve Bilançoları",
    "description": "Mimari tasarım, mühendislik, proje yönetimi ve teknik danışmanlık hizmetlerini kapsar."
  },
  {
    "slug": "orman-urunleri-ve-mobilya",
    "name": "Orman Ürünleri ve Mobilya",
    "category": "INDUSTRIAL",
    "displayTitle": "Orman Ürünleri ve Mobilya Hisseleri ve Bilançoları",
    "description": "Kereste ve ahşap bazlı ürünler ile mobilya tasarım ve üretimini kapsar."
  },
  {
    "slug": "perakende-ticaret",
    "name": "Perakende Ticaret",
    "category": "RETAIL",
    "displayTitle": "Perakende Ticaret Hisseleri ve Bilançoları",
    "description": "Ürün ve hizmetlerin doğrudan nihai tüketiciye çeşitli kanallar (mağaza, e-ticaret vb.) aracılığıyla satışını kapsar."
  },
  {
    "slug": "petrol-ve-dogalgaz",
    "name": "Petrol ve Doğalgaz",
    "category": "ENERGY",
    "displayTitle": "Petrol ve Doğalgaz Hisseleri ve Bilançoları",
    "description": "Petrol ve doğalgazın aranması, çıkarılması, ilk işlenmesi ve tedarik zinciri faaliyetlerini kapsar."
  },
  {
    "slug": "reklamcilik-ve-pazar-arastirmasi",
    "name": "Reklamcılık ve Pazar Araştırması",
    "category": "INDUSTRIAL",
    "displayTitle": "Reklamcılık ve Pazar Araştırması Hisseleri ve Bilançoları",
    "description": "Reklam, medya planlama, marka yönetimi ve tüketici içgörüsü üretimine yönelik pazar araştırmalarını kapsar."
  },
  {
    "slug": "savunma",
    "name": "Savunma",
    "category": "TECHNOLOGY",
    "displayTitle": "Savunma Hisseleri ve Bilançoları",
    "description": "Askeri teçhizat, savunma sistemleri, güvenlik teknolojileri ve ilgili Ar-Ge/üretim faaliyetlerini kapsar."
  },
  {
    "slug": "seyahat-acentesi-tur-operatoru",
    "name": "Seyahat Acentesi, Tur Operatörü",
    "category": "INDUSTRIAL",
    "displayTitle": "Seyahat Acentesi, Tur Operatörü Hisseleri ve Bilançoları",
    "description": "Seyahat planlama, tur organizasyonu, biletleme ve rehberlik gibi turizm odaklı hizmetleri kapsar."
  },
  {
    "slug": "sigorta-sirketleri",
    "name": "Sigorta Şirketleri",
    "category": "INSURANCE",
    "displayTitle": "Sigorta Şirketleri Hisseleri ve Bilançoları",
    "description": "Hayat, sağlık, mal ve sorumluluk gibi risklere karşı finansal koruma sağlayan sigortacılık faaliyetlerini kapsar."
  },
  {
    "slug": "spor",
    "name": "Spor",
    "category": "OTHER",
    "displayTitle": "Spor Hisseleri ve Bilançoları",
    "description": "Spor kulüpleri, eğlence parkları, kültür-sanat etkinlikleri ve boş zaman aktiviteleri sunan işletmeleri kapsar."
  },
  {
    "slug": "tarim-ve-hayvancilik-avcilik",
    "name": "Tarım ve Hayvancılık, Avcılık",
    "category": "FOOD",
    "displayTitle": "Tarım ve Hayvancılık, Avcılık Hisseleri ve Bilançoları",
    "description": "Bitkisel ve hayvansal üretim, avcılık ve tarımsal hammaddelerin ilk işlenmesini kapsar."
  },
  {
    "slug": "tas-ve-topraga-dayali",
    "name": "Taş ve Toprağa Dayalı",
    "category": "CONSTRUCTION",
    "displayTitle": "Taş ve Toprağa Dayalı Hisseleri ve Bilançoları",
    "description": "Çimento, seramik, kiremit, tuğla gibi taş ve toprağa dayalı inşaat malzemelerinin üretimini kapsar."
  },
  {
    "slug": "tekstil-giyim-esyasi-ve-deri",
    "name": "Tekstil, Giyim Eşyası ve Deri",
    "category": "INDUSTRIAL",
    "displayTitle": "Tekstil, Giyim Eşyası ve Deri Hisseleri ve Bilançoları",
    "description": "İplik ve kumaştan hazır giyim ve deri eşyalara uzanan tedarik zincirinde tasarım, üretim ve pazarlama faaliyetlerini kapsar."
  },
  {
    "slug": "telekomunikasyon",
    "name": "Telekomünikasyon",
    "category": "TELECOM",
    "displayTitle": "Telekomünikasyon Hisseleri ve Bilançoları",
    "description": "Sabit/mobil haberleşme, genişbant internet, veri merkezleri ve telekom altyapı hizmetlerini kapsar."
  },
  {
    "slug": "toptan-ticaret",
    "name": "Toptan Ticaret",
    "category": "RETAIL",
    "displayTitle": "Toptan Ticaret Hisseleri ve Bilançoları",
    "description": "Üretici ile perakendeci/kurumsal alıcı arasında büyük ölçekli mal ticareti ve dağıtımını kapsar."
  },
  {
    "slug": "ulastirma-ve-depolama",
    "name": "Ulaştırma ve Depolama",
    "category": "TRANSPORTATION",
    "displayTitle": "Ulaştırma ve Depolama Hisseleri ve Bilançoları",
    "description": "Karayolu, demiryolu, deniz ve hava taşımacılığı ile lojistik, kargo ve depolama hizmetlerini kapsar."
  },
  {
    "slug": "varlik-yonetim-sirketleri",
    "name": "Varlık Yönetim Şirketleri",
    "category": "OTHER",
    "displayTitle": "Varlık Yönetim Şirketleri Hisseleri ve Bilançoları",
    "description": "Portföy yönetimi ve yatırım fonu yönetimi dâhil, yatırımcılara profesyonel varlık yönetimi hizmetleri sunan kurumları kapsar."
  },
  {
    "slug": "yayincilik",
    "name": "Yayıncılık",
    "category": "INDUSTRIAL",
    "displayTitle": "Yayıncılık Hisseleri ve Bilançoları",
    "description": "Kitap, dergi, gazete ve dijital yayınların hazırlanması, basımı ve dağıtımını kapsar."
  },
  {
    "slug": "yiyecek-ve-icecek-hizmetleri",
    "name": "Yiyecek ve İçecek Hizmetleri",
    "category": "FOOD",
    "displayTitle": "Yiyecek ve İçecek Hizmetleri Hisseleri ve Bilançoları",
    "description": "Restorancılık, fast-food, kafeler ve catering dâhil yiyecek-içecek sunum hizmetlerini kapsar."
  }
];

const BY_SLUG = new Map<string, CanonicalSectorDef>(
  CANONICAL_SECTORS.map((s) => [s.slug, s])
);

const BY_NAME = new Map<string, CanonicalSectorDef>(
  CANONICAL_SECTORS.map((s) => [s.name.toLocaleLowerCase("tr-TR"), s])
);

// Eski FinAi URL slug'ları için geriye dönük uyumlu alias haritası
const LEGACY_SLUG_ALIASES: Record<string, string> = {
  "banka": "bankalar",
  "bankacilik": "bankalar",
  "holding": "holdingler-ve-yatirim-sirketleri",
  "elektrik": "elektrik-gaz-ve-buhar",
  "enerji": "elektrik-gaz-ve-buhar",
  "sinai": "kimya-ilac-petrol-lastik-ve-plastik",
  "teknoloji": "bilisim",
  "gayrimenkul-yatirim-ortakligi": "gayrimenkul-yatirim-ortakliklari",
  "gayrimenkul": "gayrimenkul-faaliyetleri",
  "gida": "gida-icecek-ve-tutun",
  "metal-ana": "ana-metal-sanayi",
  "ticaret": "perakende-ticaret",
  "ulastirma": "ulastirma-ve-depolama",
  "sigorta": "sigorta-sirketleri",
  "finans": "araci-kurumlar",
  "araci-kurum-ve-finans": "araci-kurumlar",
  "tekstil": "tekstil-giyim-esyasi-ve-deri",
  "hizmetler": "yiyecek-ve-icecek-hizmetleri",
  "insaat": "insaat-ve-bayindirlik-isleri",
  "tas-toprak-cimento": "tas-ve-topraga-dayali",
  "turizm": "konaklama",
  "madencilik": "madencilik-ve-tas-ocakciligi",
  "iletisim": "telekomunikasyon",
  "saglik": "insan-sagligi-ve-sosyal-hizmetler",
  "otomotiv": "metal-esya-makine-elektrikli-cihaz-ulasim-araclari"
};

const LEGACY_NAME_ALIASES: Record<string, string> = {
  "banka": "bankalar",
  "bankacılık": "bankalar",
  "holding": "holdingler-ve-yatirim-sirketleri",
  "holding & yatırım": "holdingler-ve-yatirim-sirketleri",
  "elektrik": "elektrik-gaz-ve-buhar",
  "enerji & elektrik": "elektrik-gaz-ve-buhar",
  "sınai": "kimya-ilac-petrol-lastik-ve-plastik",
  "sınai & üretim": "kimya-ilac-petrol-lastik-ve-plastik",
  "teknoloji": "bilisim",
  "teknoloji & bilişim": "bilisim",
  "gyo & gayrimenkul": "gayrimenkul-yatirim-ortakliklari",
  "gayrimenkul yatırım ortaklığı": "gayrimenkul-yatirim-ortakliklari",
  "gıda": "gida-icecek-ve-tutun",
  "gıda & içecek": "gida-icecek-ve-tutun",
  "demir-çelik & metal": "ana-metal-sanayi",
  "metal ana": "ana-metal-sanayi",
  "perakende & ticaret": "perakende-ticaret",
  "ticaret": "perakende-ticaret",
  "ulaştırma": "ulastirma-ve-depolama",
  "ulaştırma & havacılık": "ulastirma-ve-depolama",
  "sigortacılık": "sigorta-sirketleri",
  "finans": "araci-kurumlar",
  "aracı kurum & finans": "araci-kurumlar",
  "tekstil": "tekstil-giyim-esyasi-ve-deri",
  "tekstil & giyim": "tekstil-giyim-esyasi-ve-deri",
  "inşaat": "insaat-ve-bayindirlik-isleri",
  "inşaat & çimento": "insaat-ve-bayindirlik-isleri",
  "turizm": "konaklama",
  "turizm & konaklama": "konaklama",
  "madencilik": "madencilik-ve-tas-ocakciligi",
  "iletişim": "telekomunikasyon",
  "iletişim & telekom": "telekomunikasyon",
  "sağlık & ilaç": "insan-sagligi-ve-sosyal-hizmetler",
  "otomotiv & yan sanayi": "metal-esya-makine-elektrikli-cihaz-ulasim-araclari",
  "hizmetler": "yiyecek-ve-icecek-hizmetleri"
};

const DEFAULT_SECTOR: CanonicalSectorDef =
  BY_SLUG.get("imalat") || CANONICAL_SECTORS[0];

export function isEtfOrCertificate(symbol: string): boolean {
  const clean = (symbol || "").toUpperCase().replace(/\.IS$/i, "").trim();
  return sectorMapping[clean] === ETF_SECTOR_LABEL;
}

export function getCanonicalSectorBySlug(slug: string): CanonicalSectorDef | null {
  const clean = (slug || "").toLowerCase().trim();
  if (!clean) return null;
  return BY_SLUG.get(clean) || BY_SLUG.get(LEGACY_SLUG_ALIASES[clean] || "") || null;
}

export function getCanonicalSectorByName(name: string): CanonicalSectorDef | null {
  const clean = (name || "").toLocaleLowerCase("tr-TR").trim();
  if (!clean) return null;
  const direct = BY_NAME.get(clean);
  if (direct) return direct;
  const aliasSlug = LEGACY_NAME_ALIASES[clean];
  return aliasSlug ? BY_SLUG.get(aliasSlug) || null : null;
}

export function getCanonicalSector(symbol: string): CanonicalSectorDef {
  const clean = (symbol || "").toUpperCase().replace(/\.IS$/i, "").trim();
  const mappedName = sectorMapping[clean];
  if (!mappedName || mappedName === ETF_SECTOR_LABEL) {
    return DEFAULT_SECTOR;
  }
  return getCanonicalSectorByName(mappedName) || DEFAULT_SECTOR;
}

export function getAllSymbolsInCanonicalSector(slugOrName: string): string[] {
  const def =
    getCanonicalSectorBySlug(slugOrName) || getCanonicalSectorByName(slugOrName);
  if (!def) return [];
  const target = def.name;
  return Object.entries(sectorMapping)
    .filter(([, sec]) => sec === target)
    .map(([sym]) => sym);
}
