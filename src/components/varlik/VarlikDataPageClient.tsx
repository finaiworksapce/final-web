"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { fetchWithSwr, getCached, getLivePriceTtlMs } from "@/lib/client-swr-cache";
import Link from "next/link";
import { useTheme } from "next-themes";
import { 
  TrendingUp, 
  TrendingDown, 
  Search, 
  ChevronRight, 
  ChevronLeft,
  Activity,
  Info,
  BarChart3,
  RefreshCw,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Trophy,
  Flame,
  X,
  Filter,
  ChevronDown,
  Coins,
  Minus,
  Layers,
  Sparkles,
  Building2,
  Check
} from "lucide-react";
import { cn } from "@/lib/utils";
import { STOCK_SECTORS } from "@/lib/constants/assets-mapping";
import TradingViewScreenerWidget from "@/components/TradingViewScreenerWidget";
import StockLogo from "@/components/StockLogo";
import { BistScreenerStockItem } from "@/app/api/bist/screener/route";
import { PageTour, type PageTourStep } from "@/components/tour/PageTour";

const STOCKS_TOUR_STEPS: PageTourStep[] = [
    {
        element: "#finai-stocks-monthly",
        title: "Aylık En Çok Kazandıran Hisseler",
        description:
            "Son 1 ayda Borsa İstanbul'da en yüksek getiriyi sağlayan lider hisseleri canlı sütun grafiğinde görüp tek tıkla detay sayfasına geçebilirsin.",
        placement: "right",
    },
    {
        element: "#finai-stocks-movers",
        title: "Günün Enleri",
        description:
            "Günün en çok kazandıran, kaybettiren ve en yüksek işlem hacmine ulaşan BIST hisselerini sekmeler arasında anlık takip edebilirsin.",
        placement: "left",
    },
    {
        element: "#finai-stocks-screener",
        title: "Canlı BIST Hisse Tarayıcısı",
        description:
            "Tüm Borsa İstanbul hisselerini fiyat, değişim, hacim, F/K ve sektör filtreleriyle tarayarak kendi yatırım fırsatlarını keşfedebilirsin.",
        placement: "top",
    },
];

// BIST Şirket Tam Adları Kataloğu
const STOCK_NAMES: Record<string, string> = {
    "ATATR": "Ata Turizm İşletmecilik Taşımacılık Madencilik Kuyumculuk San. ve Dış Ticaret A.Ş.",
    "BESTE": "Best Brands Grup Enerji Yatırım A.Ş.",
    "AKHAN": "Akhan Un Fabrikası ve Tarım Ürünleri Gıda Sanayi Tic. A.Ş.",
    "NETCD": "Netcad Yazılım A.Ş.",
    "ZGYO": "Z Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "MEYSU": "Meysu Gıda San. ve Tic. A.Ş.",
    "ARFYE": "Arf Bio Yenilenebilir Enerji Üretim A.Ş.",
    "ZERGY": "Zeray Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "PAHOL": "Pasifik Holding A.Ş.",
    "ECOGR": "Ecogreen Enerji Holding A.Ş.",
    "MARMR": "Marmara Holding A.Ş.",
    "DOFRB": "Dof Robotik Sanayi A.Ş.",
    "BULGS": "Bulls Girişim Sermayesi Yatırım Ortaklığı A.Ş.",
    "BALSU": "Balsu Gıda San. ve Tic. A.Ş.",
    "KLYPV": "Kalyon Güneş Teknolojileri Üretim A.Ş.",
    "ENDAE": "Enda Enerji Holding A.Ş.",
    "VSNMD": "Vişne Madencilik Üretim San. ve Tic. A.Ş.",
    "DSTKF": "Destek Finans Faktoring A.Ş.",
    "BIGEN": "Birleşim Grup Enerji Yatırımları A.Ş.",
    "SERNT": "Seranit Granit Seramik San. ve Tic. A.Ş.",
    "MOPAS": "Mopaş Marketcilik Gıda San. ve Tic. A.Ş.",
    "AKFIS": "Akfen İnşaat Turizm ve Ticaret A.Ş.",
    "GLRMK": "Gülermak Ağır Sanayi İnşaat ve Taahhüt A.Ş.",
    "EGEGY": "Egeyapı Avrupa Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "ARMGD": "Armada Gıda Ticaret Sanayi A.Ş.",
    "SMRVA": "Sümer Varlık Yönetim A.Ş.",
    "CGCAM": "Çağdaş Cam San. ve Tic. A.Ş.",
    "BINBN": "(binbin) Bin Ulaşım ve Akıllı Şehir Teknolojileri A.Ş.",
    "DURKN": "Durukan Şekerleme San. ve Tic. A.Ş.",
    "CEMZY": "Cem Zeytin A.Ş.",
    "OZATD": "Özata Denizcilik San. ve Tic. A.Ş.",
    "AHSGY": "Ahes Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "GUNDG": "Gündoğdu Gıda Süt Ürünleri San. ve Dış Tic. A.Ş.",
    "TCKRC": "Kıraç Galvaniz Telekominikasyon Metal Makine İnşaat Elektrik San. ve Tic. A.Ş.",
    "BAHKM": "Bahadır Kimya San. ve Tic. A.Ş.",
    "DCTTR": "Dct Trading Dış Ticaret A.Ş.",
    "SEGMN": "Seğmen Kardeşler Gıda Üretim ve Ambalaj Sanayi A.Ş.",
    "EFOR": "Efor Yatırım Sanayi Tic. A.Ş.",
    "HOROZ": "Horoz Lojistik Kargo Hizmetleri ve Tic. A.Ş.",
    "YIGIT": "Yiğit Akü Malzemeleri Nakliyat Turizm İnşaat San. ve Tic. A.Ş.",
    "ALKLC": "Altınkılıç Gıda ve Süt San. Tic. A.Ş.",
    "OZYSR": "Özyaşar Tel ve Galvanizleme San. A.Ş.",
    "ONRYT": "Onur Yüksek Teknoloji A.Ş.",
    "HRKET": "Hareket Proje Taşımacılığı ve Yük Mühendisliği A.Ş.",
    "KOCMT": "Koç Metalurji A.Ş.",
    "ALTNY": "Altınay Savunma Teknolojileri A.Ş.",
    "KOTON": "Koton Mağazacılık Tekstil San. ve Tic. A.Ş.",
    "LILAK": "Lila Kağıt San. ve Tic. A.Ş.",
    "RGYAS": "Rönesans Gayrimenkul Yatırım A.Ş.",
    "ENTRA": "Ic Enterra Yenilenebilir Enerji A.Ş.",
    "ODINE": "Odine Solutions Teknoloji Tic. ve San. A.Ş.",
    "MOGAN": "Mogan Enerji Yatırım Holding A.Ş.",
    "ARTMS": "Artemis Halı A.Ş.",
    "OBAMS": "Oba Makarnacılık San. ve Tic. A.Ş.",
    "ALVES": "Alves Kablo San. ve Tic. A.Ş.",
    "LMKDC": "Limak Doğu Anadolu Çimento San. ve Tic. A.Ş.",
    "BORSK": "Bor Şeker A.Ş.",
    "PATEK": "Pasifik Teknoloji A.Ş.",
    "AVPGY": "Avrupakent Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "MEGMT": "Mega Metal San. ve Tic. A.Ş.",
    "KBORU": "Kuzey Boru A.Ş.",
    "SURGY": "Sur Tatil Evleri Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "CATES": "Çates Elektrik Üretim A.Ş.",
    "SKYMD": "Şeker Yatırım Menkul Değerler A.Ş.",
    "BEGYO": "Batı Ege Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "AGROT": "Agrotech Yüksek Teknoloji ve Yatırım A.Ş.",
    "EKOS": "Ekos Teknoloji ve Elektrik A.Ş.",
    "BINHO": "1000 Yatırımlar Holding A.Ş.",
    "MARBL": "Tureks Turunç Madencilik İç ve Dış Tic. A.Ş.",
    "TABGD": "Tab Gıda San. ve Tic. A.Ş.",
    "VRGYO": "Vera Konsept Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "MHRGY": "Mhr Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "BORLS": "Borlease Otomotiv A.Ş.",
    "DOFER": "Dofer Yapı Malzemeleri San. ve Tic. A.Ş.",
    "MEKAG": "Meka Global Makine İmalat San. ve Tic. A.Ş.",
    "DMRGD": "Dmr Unlu Mamuller Üretim Gıda Toptan Perakende İhracat A.Ş.",
    "ADGYO": "Adra Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "HATSN": "Hat-San Gemi İnşaa Bakım Onarım Deniz Nakliyat San. ve Tic. A.Ş.",
    "REEDR": "Reeder Teknoloji San. ve Tic. A.Ş.",
    "GIPTA": "Gıpta Ofis Kırtasiye ve Promosyon Ürünleri İmalat San. A.Ş.",
    "TARKM": "Tarkim Bitki Koruma San. ve Tic. A.Ş.",
    "EBEBK": "Ebebek Mağazacılık A.Ş.",
    "KZGYO": "Kuzugrup Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "ENERY": "Enerya Enerji A.Ş.",
    "TATEN": "Tatlıpınar Enerji Üretim A.Ş.",
    "OFSYM": "Ofis Yem Gıda San. Tic. A.Ş.",
    "IZENR": "İzdemir Enerji Elektrik Üretim A.Ş.",
    "ASGYO": "Asce Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "KLSER": "Kaleseramik, Çanakkale Kalebodur Seramik Sanayi A.Ş.",
    "FZLGY": "Fuzul Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "ATAKP": "Atakey Patates Gıda San. ve Tic. A.Ş.",
    "FORTE": "Forte Bilgi İletişim Teknolojileri ve Savunma Sanayi A.Ş.",
    "A1CAP": "A1 Capital Yatırım Menkul Değerler A.Ş.",
    "PASEU": "Pasifik Eurasia Lojistik Dış Ticaret A.Ş.",
    "KTLEV": "Katılımevim Tasarruf Finansman A.Ş.",
    "BIENY": "Bien Yapı Ürünleri San. Turizm ve Tic. A.Ş.",
    "KAYSE": "Kayseri Şeker Fabrikası A.Ş.",
    "BIGCH": "(BigChefs) Büyük Şefler Gıda Turizm Tekstil Danışmanlık Organizasyon Eğitim San. ve Tic. A.Ş.",
    "CWENE": "Cw Enerji Mühendislik Tic. ve San. A.Ş.",
    "GRTHO": "Graınturk Holding A.Ş.",
    "EUPWR": "Europower Enerji ve Otomasyon Teknolojileri San. Tic. A.Ş.",
    "CVKMD": "Cvk Maden İşletmeleri San. ve Tic. A.Ş.",
    "KOPOL": "Koza Polyester San. ve Tic. A.Ş.",
    "EKSUN": "Eksun Gıda Tarım San. ve Tic. A.Ş.",
    "AKFYE": "Akfen Yenilenebilir Enerji A.Ş.",
    "GOKNR": "Göknur Gıda Maddeleri Enerji İmalat İthalat İhracat Tic. ve San. A.Ş.",
    "BVSAN": "Bülbüloğlu Vinç San. ve Tic. A.Ş.",
    "MACKO": "Maçkolik İnternet Hizmetleri Tic. A.Ş.",
    "ASTOR": "Astor Enerji A.Ş.",
    "TNZTP": "Tapdi Oksijen Özel Sağlık ve Eğitim Hizmetleri San. Tic. A.Ş.",
    "SOKE": "Söke Değirmencilik San. ve Tic. A.Ş.",
    "SDTTR": "Sdt Uzay ve Savunma Teknolojileri A.Ş.",
    "ONCSM": "Oncosem Onkolojik Sistemler San. ve Tic. A.Ş.",
    "EYGYO": "Eyg Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "TERA": "Tera Yatırım Menkul Değerler A.Ş.",
    "AHGAZ": "Ahlatcı Doğal Gaz Dağıtım Enerji ve Yatırım A.Ş.",
    "BRKVY": "Birikim Varlık Yönetim A.Ş.",
    "PLTUR": "Platform Turizm Taşımacılık Gıda İnşaat Temizlik Hizmetleri San. ve Tic. A.Ş.",
    "OZSUB": "Özsu Balık Üretim A.Ş.",
    "SNICA": "Sanica Isı Sanayi A.Ş.",
    "ALFAS": "Alfa Solar Enerji San. ve Tic. A.Ş.",
    "AZTEK": "Aztek Teknoloji Ürünleri A.Ş.",
    "HKTM": "Hidropar Hareket Kontrol Teknolojileri Merkezi San. ve Tic. A.Ş.",
    "BARMA": "Barem Ambalaj San. ve Tic. A.Ş.",
    "KRPLS": "Koroplast Temizlik Ambalaj Ürünleri San. ve Dış Ticaret A.Ş.",
    "KLRHO": "Kiler Holding A.Ş.",
    "RUBNS": "Rubenis Tekstil San. Tic. A.Ş.",
    "KCAER": "Kocaer Çelik San. ve Tic. A.Ş.",
    "PRDGS": "Pardus Girişim Sermayesi Yatırım Ortaklığı A.Ş.",
    "MAKIM": "Makim Makina Teknolojileri San. Tic. A.Ş.",
    "EUREN": "Europen Endüstri İnşaat San. ve Tic. A.Ş.",
    "SEGYO": "Şeker Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "SUNTK": "Sun Tekstil San. ve Tic. A.Ş.",
    "YYLGD": "Yayla Agro Gıda San. ve Tic. A.Ş.",
    "BMSTL": "Bms Birleşik Metal San. ve Tic. A.Ş.",
    "IMASM": "İmaş Makine Sanayi A.Ş.",
    "KMPUR": "Kimteks Poliüretan San. ve Tic. A.Ş.",
    "CONSE": "Consus Enerji İşletmeciliği ve Hizmetleri A.Ş.",
    "SUWEN": "Suwen Tekstil Sanayi Pazarlama A.Ş.",
    "LIDER": "Ldr Turizm A.Ş.",
    "SMRTG": "Smart Güneş Enerjisi Teknolojileri Ar-Ge Üretim San. ve Tic. A.Ş.",
    "ENSRI": "Ensari Deri Gıda San. ve Tic. A.Ş.",
    "GRSEL": "Gür-Sel Turizm Taşımacılık ve Servis Tic. A.Ş.",
    "GZNMI": "Gezinomi Seyahat Turizm Tic. A.Ş.",
    "KLSYN": "Koleksiyon Mobilya Sanayi A.Ş.",
    "HTTBT": "Hitit Bilgisayar Hizmetleri A.Ş.",
    "INVES": "Investco Holding A.Ş.",
    "DAPGM": "Dap Gayrimenkul Geliştirme A.Ş.",
    "HUNER": "Hun Yenilenebilir Enerji Üretim A.Ş.",
    "PNLSN": "Panelsan Çatı Cephe Sistemleri San. ve Tic. A.Ş.",
    "ERCB": "Erciyas Çelik Boru San. A.Ş.",
    "PSGYO": "Pasifik Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "PCILT": "Pc İletişim ve Medya Hizmetleri San. Tic. A.Ş.",
    "GMTAS": "Gimat Mağazacılık San. ve Tic. A.Ş.",
    "KONKA": "Konya Kağıt San. ve Tic. A.Ş.",
    "MOBTL": "Mobiltel İletişim Hizmetleri San. ve Tic. A.Ş.",
    "MIATK": "Mia Teknoloji A.Ş.",
    "ISSEN": "İşbir Sentetik Dokuma Sanayi A.Ş.",
    "ELITE": "Elite Naturel Organik Gıda San. ve Tic. A.Ş.",
    "ARASE": "Doğu Aras Enerji Yatırımları A.Ş.",
    "ULUFA": "Ulusal Faktoring A.Ş.",
    "IHAAS": "İhlas Haber Ajansı A.Ş.",
    "ANGEN": "Anatolia Tanı ve Biyoteknoloji Ürünleri Ar-Ge San. ve Tic. A.Ş.",
    "HEDEF": "Hedef Holding A.Ş.",
    "GLCVY": "Gelecek Varlık Yönetimi A.Ş.",
    "MAGEN": "Margün Enerji Üretim San. ve Tic. A.Ş.",
    "KIMMR": "Ersan Alışveriş Hizmetleri ve Gıda San. Tic. A.Ş.",
    "TEZOL": "Europap Tezol Kağıt San. ve Tic. A.Ş.",
    "YEOTK": "Yeo Teknoloji Enerji ve Endüstri A.Ş.",
    "EGEPO": "Nasmed Özel Sağlık Hizmetleri Ticaret A.Ş.",
    "BRLSM": "Birleşim Mühendislik Isıtma Soğutma Havalandırma San. ve Tic. A.Ş.",
    "GESAN": "Girişim Elektrik Sanayi Taahhüt ve Tic. A.Ş.",
    "KZBGY": "Kızılbük Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "GENIL": "Gen İlaç ve Sağlık Ürünleri San. ve Tic. A.Ş.",
    "MANAS": "Manas Enerji Yönetimi San. ve Tic. A.Ş.",
    "A1YEN": "A1 Yenilenebilir Enerji Üretim A.Ş.",
    "ESCAR": "Escar Turizm Taşımacılık Ticaret A.Ş.",
    "VBTYZ": "Vbt Yazılım A.Ş.",
    "KTSKR": "Kütahya Şeker Fabrikası A.Ş.",
    "EDATA": "E-Data Teknoloji Pazarlama A.Ş.",
    "MEDTR": "Meditera Tıbbi Malzeme San. ve Tic. A.Ş.",
    "SELVA": "Selva Gıda Sanayi A.Ş.",
    "BASGZ": "Başkent Doğalgaz Dağıtım Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "OYYAT": "Oyak Yatırım Menkul Değerler A.Ş.",
    "BMSCH": "Bms Çelik Hasır San. ve Tic. A.Ş.",
    "UNLU": "Ünlü Yatırım Holding A.Ş.",
    "BOBET": "Boğaziçi Beton San. ve Tic. A.Ş.",
    "ATATP": "Atp Yazılım ve Teknoloji A.Ş.",
    "MERCN": "Mercan Kimya San. ve Tic. A.Ş.",
    "KLKIM": "Kalekim Kimyevi Maddeler San. ve Tic. A.Ş.",
    "PENTA": "Penta Teknoloji Ürünleri Dağıtım Ticaret A.Ş.",
    "ZRGYO": "Ziraat Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "CANTE": "Çan2 Termik A.Ş.",
    "AYDEM": "Aydem Yenilenebilir Enerji A.Ş.",
    "BIOEN": "Biotrend Çevre ve Enerji Yatırımları A.Ş.",
    "GWIND": "Galata Wind Enerji A.Ş.",
    "TUREX": "Tureks Turizm Taşımacılık A.Ş.",
    "QUAGR": "Qua Granite Hayal Yapı ve Ürünleri San. Tic. A.Ş.",
    "MTRKS": "Matriks Finansal Teknolojiler A.Ş.",
    "NTGAZ": "Naturelgaz Sanayi ve Ticaret A.Ş.",
    "ISKPL": "Işık Plastik Sanayi ve Dış Ticaret Pazarlama A.Ş.",
    "ARZUM": "Arzum Elektrikli Ev Aletleri San. ve Tic. A.Ş.",
    "KRVGD": "Kervan Gıda San. ve Tic. A.Ş.",
    "ESEN": "Esenboğa Elektrik Üretim A.Ş.",
    "DNISI": "Dinamik Isı Yalıtım Malzemeleri San. ve Tic. A.Ş.",
    "FADE": "Fade Gıda Yatırım San. ve Tic. A.Ş.",
    "BAYRK": "Bayrak Ebt Taban San. ve Tic. A.Ş.",
    "ARDYZ": "Ard Grup Bilişim Teknolojileri A.Ş.",
    "PAPIL": "Papilon Savunma Teknoloji ve Tic. A.Ş.",
    "YKSLN": "Yükselen Çelik A.Ş.",
    "NATEN": "Naturel Yenilenebilir Enerji A.Ş.",
    "DERHL": "Derlüks Yatırım Holding A.Ş.",
    "CEOEM": "Ceo Event Medya A.Ş.",
    "SMART": "Smartiks Yazılım A.Ş.",
    "FORMT": "Formet Çelik Kapı San. ve Tic. A.Ş.",
    "KFEIN": "Kafein Yazılım Hizmetleri Ticaret A.Ş.",
    "SOKM": "Şok Marketler Ticaret A.Ş.",
    "PEKGY": "Peker Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "MPARK": "MLP Sağlık Hizmetleri A.Ş.",
    "ENJSA": "Enerjisa Enerji A.Ş.",
    "TLMAN": "Trabzon Liman İşletmeciliği A.Ş.",
    "SAFKR": "Safkar Ege Soğutmacılık Klima Soğuk Hava Tesisleri İhr. İth. San. ve Tic. A.Ş.",
    "MAVI": "Mavi Giyim San. ve Tic. A.Ş.",
    "FONET": "Fonet Bilgi Teknolojileri A.Ş.",
    "MSGYO": "Mistral Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "ISDMR": "İskenderun Demir ve Çelik A.Ş.",
    "VERTU": "Verusaturk Girişim Sermayesi Yatırım Ortaklığı A.Ş.",
    "BNTAS": "Bantaş Bandırma Ambalaj San. ve Tic. A.Ş.",
    "HDFGS": "Hedef Girişim Sermayesi Yatırım Ortaklığı A.Ş.",
    "AGESA": "Agesa Hayat ve Emeklilik A.Ş.",
    "ULUUN": "Ulusoy Un San. ve Tic. A.Ş.",
    "ULUSE": "Ulusoy Elektrik İmalat Taahhüt Tic. A.Ş.",
    "IZFAS": "İzmir Fırça San. Ve Tic. A.Ş.",
    "LIDFA": "Lider Faktoring A.Ş.",
    "PAMEL": "Pamel Yenilenebilir Elektrik Üretimi A.Ş.",
    "TUCLK": "Tuğçelik Alüminyum ve Metal Mamulleri San. Ve Tic. A.Ş.",
    "RTALB": "Rta Labaratuvarları Biyolojik Ürünler İlaç ve Makine San. Tic. A.Ş.",
    "KRGYO": "Körfez Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "POLTK": "Politeknik Metal San. ve Tic. A.Ş.",
    "GEDZA": "Gediz Ambalaj San. ve Tic. A.Ş.",
    "TMPOL": "Temapol Polimer Plastik ve İnşaat San. Tic. A.Ş.",
    "YAYLA": "Yayla Enerji Turizm Ve İnşaat Tic. A.Ş.",
    "VERUS": "Verusa Holding A.Ş.",
    "YGGYO": "Yeni Gimat Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "TURGG": "Türker Proje Gayrimenkul ve Yatırım Geliştirme A.Ş.",
    "SAYAS": "Say Yenilenebilir Enerji Ekipmanları San. ve Tic. A.Ş.",
    "OTTO": "Otto Holding A.Ş.",
    "PAGYO": "Panora Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "ODAS": "Odaş Elektrik Üretim San. Tic. A.Ş.",
    "PGSUS": "Pegasus Hava Taşımacılığı A.Ş.",
    "SRVGY": "Servet Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "HLGYO": "Halk Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "AKSGY": "Akiş Gayrımenkul Yatırım Ortaklığı A.Ş.",
    "AVHOL": "Avrupa Yatırım Holding A.Ş.",
    "TMSN": "Tümosan Motor ve Traktör Sanayi A.Ş.",
    "BERA": "Bera Holding A.Ş.",
    "LYDYE": "Lydia Yeşil Enerji Kaynakları A.Ş.",
    "KUYAS": "Kuyaş Yatırım A.Ş.",
    "JANTS": "Jantsa Jant San. ve Tic. A.Ş.",
    "DENGE": "Denge Yatırım Holding A.Ş.",
    "ETILR": "Etiler Gıda ve Ticari Yatırımlar San. ve Tic. A.Ş.",
    "ACSEL": "Acıselsan Acıpayam Selüloz San. ve Tic. A.Ş.",
    "TGSAS": "Tgs Dış Ticaret A.Ş.",
    "POLHO": "Polisan Holding A.Ş.",
    "OSTIM": "Ostim Endüstriyel Yatırımlar ve İşletme A.Ş.",
    "TKNSA": "Teknosa İç ve Dış Ticaret A.Ş.",
    "ORGE": "Orge Enerji Elektrik Taahhüt A.Ş.",
    "SANFM": "Sanifoam Sünger San. ve Tic. A.Ş.",
    "BEYAZ": "Beyaz Filo Oto Kiralama A.Ş.",
    "NIBAS": "Niğbaş Niğde Beton San. ve Tic. A.Ş.",
    "OSMEN": "Osmanlı Yatırım Menkul Değerler A.Ş.",
    "OZKGY": "Özak Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "AVOD": "(Avod) A.V.O.D. Kurutulmuş Gıda ve Tarım Ürünleri San. Tic. A.Ş.",
    "ADESE": "Adese Gayrimenkul Yatırım A.Ş.",
    "INFO": "İnfo Yatırım Menkul Değerler A.Ş.",
    "GLRYH": "Güler Yatırım Holding A.Ş.",
    "DAGI": "Dagi Giyim San. ve Tic. A.Ş.",
    "KRONT": "Kron Teknoloji A.Ş.",
    "BLCYT": "Bilici Yatırım San. ve Tic. A.Ş.",
    "YAPRK": "Yaprak Süt ve Besi Çiftlikleri San. ve Tic. A.Ş.",
    "AKFGY": "Akfen Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "KLGYO": "Kiler Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "ZEDUR": "Zedur Enerji Elektrik Üretim A.Ş.",
    "LKMNH": "Lokman Hekim Engürüsağ Sağlık Turizm Eğitim Hizmetleri ve İnşaat Taahhüt A.Ş.",
    "HATEK": "Hateks Hatay Tekstil İşletmeleri A.Ş.",
    "DESPC": "Despec Bilgisayar Paz. ve Tic. A.Ş.",
    "DOCO": "DO &#038; CO Aktiengesellschaft",
    "EKGYO": "Emlak Konut Gayrimenkul Yatırım A.Ş.",
    "KATMR": "Katmerciler Araç Üstü Ekipman San. ve Tic. A.Ş.",
    "IHYAY": "İhlas Yayın Holding A.Ş.",
    "TRGYO": "Torunlar Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "MRGYO": "Martı Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "GEDIK": "Gedik Yatırım Menkul Değerler A.Ş.",
    "RYGYO": "Reysaş Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "CEMAS": "Çemaş Döküm Sanayi A.Ş.",
    "ANELE": "Anel Elektrik Proje Taahhüt ve Tic. A.Ş.",
    "IHGZT": "İhlas Gazetecilik A.Ş.",
    "AKSEN": "Aksa Enerji Üretim A.Ş.",
    "TSGYO": "Tskb Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "TRALT": "Türk Altın İşletmeleri A.Ş.",
    "GOZDE": "Gözde Girişim Sermayesi Yatırım Ortaklığı A.Ş.",
    "LRSHO": "Loras Holding A.Ş.",
    "TTKOM": "Türk Telekomünikasyon A.Ş.",
    "TKFEN": "Tekfen Holding A.Ş.",
    "ALBRK": "Albaraka Türk Katılım Bankası A.Ş.",
    "SNGYO": "Sinpaş Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "ISMEN": "İş Yatırım Menkul Değerler A.Ş.",
    "HALKB": "Türkiye Halk Bankası A.Ş.",
    "TAVHL": "Tav Havalimanları Holding A.Ş.",
    "UFUK": "Ufuk Yatırım Yönetim ve Gayrimenkul A.Ş.",
    "KAREL": "Karel Elektronik San. ve Tic. A.Ş.",
    "INGRM": "Ingram Micro Bilişim Sistemleri A.Ş.",
    "CCOLA": "Coca-Cola İçecek A.Ş.",
    "SELEC": "Selçuk Ecza Deposu Tic. ve San. A.Ş.",
    "VESBE": "Vestel Beyaz Eşya San. ve Tic. A.Ş.",
    "DGATE": "Datagate Bilgisayar Malzemeleri Ticaret A.Ş.",
    "RYSAS": "Reysaş Taşımacılık ve Lojistik Ticaret A.Ş.",
    "VAKBN": "Türkiye Vakıflar Bankası T.A.O.",
    "BIMAS": "Bim Birleşik Mağazalar A.Ş.",
    "MARKA": "Marka Yatırım Holding A.Ş.",
    "TSPOR": "Trabzonspor Sportif Yatırım ve Ticaret A.Ş.",
    "ISGSY": "İş Girişim Sermayesi Yatırım Ortaklığı A.Ş.",
    "INDES": "İndeks Bilgisayar Sistemleri Mühendislik San. ve Tic. A.Ş.",
    "DOAS": "Doğuş Otomotiv Servis ve Ticaret A.Ş.",
    "TTRAK": "Türk Traktör ve Ziraat Makineleri A.Ş.",
    "DESA": "Desa Deri San. ve Tic. A.Ş.",
    "YESIL": "Yeşil Yatırım Holding A.Ş.",
    "FENER": "Fenerbahçe Fulbol A.Ş.",
    "GEREL": "Gersan Elektrik Tic. San. A.Ş.",
    "TRMET": "TR Anadolu Metal Madencilik İşletmeleri A.Ş.",
    "BLUME": "Blume Metal Kimya A.Ş.",
    "GSRAY": "Galatasaray Sportif Sınai ve Ticari Yatırımlar A.Ş.",
    "BJKAS": "Beşiktaş Futbol Yatırımları San. ve Tic. A.Ş.",
    "ALKA": "Alkim Kağıt San. ve Tic. A.Ş.",
    "ARENA": "Arena Bilgisayar San. ve Tic. A.Ş.",
    "LINK": "Link Bilgisayar Sistemleri Yazılımı ve Donanımı San. ve Tic. A.Ş.",
    "TEKTU": "Tek-Art İnşaat Ticaret Turizm Sanayi ve Yatırımlar A.Ş.",
    "MNDRS": "Menderes Tekstil San. ve Tic. A.Ş.",
    "ESCOM": "Escort Teknoloji Yatırım A.Ş.",
    "TCELL": "Turkcell İletişim Hizmetleri A.Ş.",
    "ICUGS": "Icu Girişim Sermayesi Yatırım Ortaklığı A.Ş.",
    "AKENR": "Akenerji Elektrik Üretim A.Ş.",
    "AYEN": "Ayen Enerji A.Ş.",
    "TRENJ": "TR Doğal Enerji Kaynakları Araştırma ve Üretim A.Ş.",
    "RUZYE": "Ruzy Madencilik ve Enerji Yatırımları San. ve Tic. A.Ş.",
    "ZOREN": "Zorlu Enerji Elektrik Üretim A.Ş.",
    "LOGO": "Logo Yazılım San. ve Tic. A.Ş.",
    "BSOKE": "Batısöke Söke Çimento Sanayii T.A.Ş.",
    "BIGTK": "Big Medya Teknoloji A.Ş.",
    "ISFIN": "İş Finansal Kiralama A.Ş.",
    "ALKIM": "Alkim Alkali Kimya A.Ş.",
    "ANHYT": "Anadolu Hayat Emeklilik A.Ş.",
    "NUHCM": "Nuh Çimento Sanayi A.Ş.",
    "KARSN": "Karsan Otomotiv Sanayii ve Tic. A.Ş.",
    "AGHOL": "AG Anadolu Grubu Holding A.Ş.",
    "AKSUE": "Aksu Enerji ve Ticaret A.Ş.",
    "NUGYO": "Nurol Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "IHLGM": "İhlas Gayrimenkul Proje Geliştirme ve Tic. A.Ş.",
    "ISGYO": "İş Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "GSDHO": "Gsd Holding A.Ş.",
    "INVEO": "Inveo Yatırım Holding A.Ş.",
    "ECZYT": "Eczacıbaşı Yatırım Holding Ortaklığı A.Ş.",
    "IEYHO": "Işıklar Enerji ve Yapı Holding A.Ş.",
    "ARSAN": "Arsan Holding A.Ş.",
    "DUNYH": "Dünya Holding A.Ş.",
    "KGYO": "Koray Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "KRDMD": "Kardemir Karabük Demir Çelik San. ve Tic. A.Ş.",
    "EMKEL": "Emek Elektrik Endüstrisi A.Ş.",
    "PENGD": "Penguen Gıda Sanayi A.Ş.",
    "VAKKO": "Vakko Tekstil ve Hazır Giyim Sanayi İşletmeleri A.Ş.",
    "METRO": "Metro Ticari ve Mali Yatırımlar Holding A.Ş.",
    "CMBTN": "Çimbeton Hazırbeton ve Prefabrik Yapı Elemanları San. ve Tic. A.Ş.",
    "PRKME": "Park Elektrik Üretim Madencilik San. ve Tic. A.Ş.",
    "KLMSN": "Klimasan Klima San. ve Tic. A.Ş.",
    "KRSTL": "Kristal Kola ve Meşrubat San. Tic. A.Ş.",
    "RAYSG": "Ray Sigorta A.Ş.",
    "DMSAS": "Demisaş Döküm Emaye Mamülleri San. A.Ş.",
    "SAHOL": "Hacı Ömer Sabancı Holding A.Ş.",
    "ASUZU": "Anadolu Isuzu Otomotiv San. ve Tic. A.Ş.",
    "SKBNK": "Şekerbank T.A.Ş.",
    "VKGYO": "Vakıf Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "ALGYO": "Alarko Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "CLEBI": "Çelebi Hava Servisi A.Ş.",
    "BRYAT": "Borusan Yatırım ve Pazarlama A.Ş.",
    "SASA": "Sasa Polyester Sanayi A.Ş.",
    "RALYH": "Ral Yatırım Holding A.Ş.",
    "ULKER": "Ülker Bisküvi Sanayi A.Ş.",
    "YATAS": "Yataş Yatak ve Yorgan San. Tic. A.Ş.",
    "KNFRT": "Konfrut Tarım A.Ş.",
    "AVGYO": "Avrasya Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "ADEL": "Adel Kalemcilik Tic. Ve San. A.Ş.",
    "AKCNS": "Akçansa Çimento San. ve Tic. A.Ş.",
    "DZGYO": "Deniz Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "KAPLM": "Kaplamin Ambalaj San. ve Tic. A.Ş.",
    "BOSSA": "Bossa Tic. ve San. İşletmeleri T.A.Ş.",
    "GLYHO": "Global Yatırım Holding A.Ş.",
    "OTKAR": "Otokar Otomotiv ve Savunma Sanayi A.Ş.",
    "FRIGO": "Frigo-Pak Gida Maddeleri San. ve Tic. A.Ş.",
    "SKTAS": "Söktaş Tekstil San. ve Tic. A.Ş.",
    "BTCIM": "Batıçim Batı Anadolu Çimento Sanayii A.Ş.",
    "GOLTS": "Göltaş Göller Bölgesi Çimento San. ve Tic. A.Ş.",
    "GSDDE": "Gsd Denizcilik Gayrimenkul İnşaat San. ve Tic. A.Ş.",
    "CEMTS": "Çemtaş Çelik Makina San. ve Tic. A.Ş.",
    "AKGRT": "Aksigorta A.Ş.",
    "TUKAS": "Tukaş Gıda San. ve Tic. A.Ş.",
    "AEFES": "Anadolu Efes Biracılık ve Malt Sanayii A.Ş.",
    "TURSG": "Türkiye Sigorta A.Ş.",
    "MERKO": "Merko Gıda San. ve Tic. A.Ş.",
    "BRSAN": "Borusan Birleşik Boru Fabrikaları San. ve Tic. A.Ş.",
    "OZGYO": "Özderici Gayrimenkul Yatırım Ortaklığı A.Ş.",
    "DARDL": "Dardanel Önentaş Gıda San. A.Ş.",
    "BESLR": "Besler Gıda ve Kimya San. ve Tic. A.Ş.",
    "EPLAS": "Egeplast Ege Plastik Tic. ve San. A.Ş.",
    "IHLAS": "İhlas Holding A.Ş.",
    "GARFA": "Garanti Faktoring A.Ş.",
    "BFREN": "Bosch Fren Sistemleri San. ve Tic. A.Ş.",
    "EGPRO": "Ege Profil Tic. ve San. A.Ş.",
    "ANSGR": "Anadolu Anonim Türk Sigorta Şirketi",
    "LYDHO": "Lydia Holding A.Ş.",
    "TATGD": "Tat Gıda Sanayi A.Ş.",
    "DOHOL": "Doğan Sirketler Grubu Holding A.Ş.",
    "NETAS": "Netaş Telekomünikasyon A.Ş.",
    "BANVT": "Banvit Bandırma Vitaminli Yem San. A.Ş.",
    "BURCE": "Burçelik Bursa Çelik Döküm San. A.Ş.",
    "TRCAS": "Turcas Holding A.Ş.",
    "HURGZ": "Hürriyet Gazetecilik ve Matbaacılık A.Ş.",
    "ALARK": "Alarko Holding A.Ş.",
    "ALCAR": "Alarko Carrier San. ve Tic. A.Ş.",
    "TEHOL": "Tera Yatırım Teknoloji Holding A.Ş.",
    "PKENT": "Petrokent Turizm A.Ş.",
    "DITAS": "Ditaş Bdy Yedek Parça İmalat ve Teknik A.Ş.",
    "DURDO": "Duran Doğan Basım ve Ambalaj San. A.Ş.",
    "CRFSA": "CarrefourSA Carrefour Sabancı Ticaret Merkezi A.Ş.",
    "TUPRS": "Tüpraş Türkiye Petrol Rafinerileri A.Ş.",
    "VAKFN": "Vakıf Finansal Kiralama A.Ş.",
    "AFYON": "Afyon Çimento San. T.A.Ş.",
    "MGROS": "Migros T.A.Ş.",
    "MNDTR": "Mondi Turkey Oluklu Mukavva Kağıt ve Ambalaj San. A.Ş.",
    "EDIP": "Edip Gayrimenkul Yatırım San. ve Tic. A.Ş.",
    "TOASO": "Tofaş Türk Otomobil Fabrikası A.Ş.",
    "THYAO": "Türk Hava Yolları A.O.",
    "USAK": "Uşak Seramik Sanayii A.Ş.",
    "MRSHL": "Marshall Boya ve Vernik San. A.Ş.",
    "KONYA": "Konya Çimento Sanayii A.Ş.",
    "PARSN": "Parsan Makina Parçaları Sanayii A.Ş.",
    "KUTPO": "Kütahya Porselen Sanayii A.Ş.",
    "FMIZP": "Federal Mogul İzmit Piston ve Pim Üretim Tesisleri A.Ş.",
    "ASELS": "Aselsan Elektronik San. ve Tic. A.Ş.",
    "DGNMO": "Doğanlar Mobilya Grubu İmalat San. ve Tic. A.Ş.",
    "AKBNK": "Akbank T.A.Ş.",
    "PETKM": "Petkim Petrokimya Holding A.Ş.",
    "VESTL": "Vestel Elektronik San. ve Tic. A.Ş.",
    "ECILC": "Eis Eczacıbaşı İlaç Sınai ve Finansal Yatırımlar San. ve Tic. A.Ş.",
    "GARAN": "Türkiye Garanti Bankası A.Ş.",
    "ICBCT": "Icbc Turkey Bank A.Ş.",
    "YUNSA": "Yünsa Yünlü San. ve Tic. A.Ş.",
    "INTEM": "İntema İnşaat ve Tesisat Malz. Yat. ve Paz. A.Ş.",
    "MARTI": "Martı Otel İşletmeleri A.Ş.",
    "GENTS": "Gentaş Dekoratif Yüzeyler San. ve Tic. A.Ş.",
    "NTHOL": "Net Holding A.Ş.",
    "TBORG": "Türk Tuborg Bira ve Malt Sanayii A.Ş.",
    "BUCIM": "Bursa Çimento Fabrikası A.Ş.",
    "ALCTL": "Alcatel Lucent Teletaş Telekomunikasyon A.Ş.",
    "AYGAZ": "Aygaz A.Ş.",
    "PINSU": "Pınar Su San. ve Tic. A.Ş.",
    "AYCES": "Altın Yunus Çesme Turistik Tesisler A.Ş.",
    "MAALT": "Marmaris Altınyunus Turistik Tesisleri A.Ş.",
    "DYOBY": "Dyo Boya Fabrikaları San. ve Tic. A.Ş.",
    "OYAKC": "Oyak Çimento Fabrikaları A.Ş.",
    "YKBNK": "Yapı ve Kredi Bankası A.Ş.",
    "EGEEN": "Ege Endüstri ve Ticaret A.Ş.",
    "TSKB": "Türkiye Sınai Kalkınma Bankası A.Ş.",
    "DEVA": "Deva Holding A.Ş.",
    "PETUN": "Pınar Entegre Et ve Un Sanayi A.Ş.",
    "PNSUT": "Pınar Süt Mamulleri Sanayi A.Ş.",
    "MAKTK": "Makina Takım Endustrisi A.Ş.",
    "BAGFS": "Bagfaş Bandırma Gübre Fabrikaları A.Ş.",
    "IZMDC": "İzmir Demir Çelik Sanayi A.Ş.",
    "ARCLK": "Arçelik A.Ş.",
    "PRKAB": "Türk Prysmian Kablo ve Sistemleri A.Ş.",
    "GOODY": "Goodyear Lastikleri T.A.Ş.",
    "AKSA": "Aksa Akrilik Kimya Sanayii A.Ş.",
    "FROTO": "Ford Otomotiv Sanayi A.Ş.",
    "SISE": "Türkiye Şişe ve Cam Fabrikaları A.Ş.",
    "EREGL": "Ereğli Demir ve Çelik Fabrikaları T.A.Ş.",
    "HEKTS": "Hektaş Ticaret T.A.Ş.",
    "DOKTA": "Döktaş Dökümcülük Tic. ve San. A.Ş.",
    "KARTN": "Kartonsan Karton San. ve Tic. A.Ş.",
    "KCHOL": "Koç Holding A.Ş.",
    "CIMSA": "Çimsa Çimento San. ve Tic. A.Ş.",
    "ISCTR": "Türkiye İş Bankası A.Ş. (C)",
    "BRISA": "Brisa Bridgestone Sabancı Lastik San. ve Tic. A.Ş.",
    "EGGUB": "Ege Gübre Sanayi A.Ş.",
    "KORDS": "Kordsa Teknik Tekstil A.Ş.",
    "GUBRF": "Gübre Fabrikaları T.A.Ş.",
    "CELHA": "Çelik Halat ve Tel Sanayi A.Ş.",
    "ENKAI": "Enka İnşaat ve Sanayi A.Ş.",
    "SARKY": "Sarkuysan Elektrolit Bakır San. ve Tic. A.Ş.",
    "MERIT": "Merit Turizm Yatırım ve İşletme A.Ş."
};

// GERÇEK BIST SEKTÖREL GETİRİ VERİLERİ (KANONİK SEKTÖR İSİMLERİYLE %100 SENKRON)
const ALL_SECTORS_DATA = [
    { name: "Teknoloji & Bilişim", annualReturn: 104.4, marketCap: "180 Mr TL", leader: "ASELS" },
    { name: "Enerji & Elektrik", annualReturn: 52.4, marketCap: "290 Mr TL", leader: "TUPRS" },
    { name: "Holding & Yatırım", annualReturn: 34.2, marketCap: "550 Mr TL", leader: "KCHOL" },
    { name: "Demir-Çelik & Metal", annualReturn: 24.8, marketCap: "170 Mr TL", leader: "EREGL" },
    { name: "Perakende & Ticaret", annualReturn: 18.5, marketCap: "300 Mr TL", leader: "BIMAS" },
    { name: "Gıda & İçecek", annualReturn: 16.4, marketCap: "240 Mr TL", leader: "AEFES" },
    { name: "GYO & Gayrimenkul", annualReturn: 15.2, marketCap: "140 Mr TL", leader: "EKGYO" },
    { name: "Bankacılık", annualReturn: 13.6, marketCap: "620 Mr TL", leader: "GARAN" },
    { name: "Otomotiv & Yan Sanayi", annualReturn: 11.2, marketCap: "360 Mr TL", leader: "FROTO" },
    { name: "Ulaştırma & Havacılık", annualReturn: 1.6, marketCap: "450 Mr TL", leader: "THYAO" }
];

type TopTab = 'gainers' | 'losers' | 'volume';

// GÜVENLİ COMPACT SAYI FORMATLAYICI (BIST Tarayıcısı ile 100% Uyumlu Hacim Formatı)
function formatCompactNumber(val: number | null | undefined): string {
  if (val == null || !Number.isFinite(val) || val <= 0) return "-";
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1_000_000_000_000) {
    return `${sign}${(abs / 1_000_000_000_000).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} T`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} M`;
  }
  if (abs >= 1_000) {
    return `${sign}${(abs / 1_000).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} K`;
  }
  return `${sign}${abs.toLocaleString("tr-TR")}`;
}

// SEKTÖR HEATMAP DİNAMİK RENK YOĞUNLUĞU HESAPLAYICI (BELİRGİN AÇIK SEVİYELER)
function getSectorHeatmapStyle(annualReturn: number, isSelected: boolean) {
  if (isSelected) {
    return "bg-[#0E1E38] text-white border-[#78B8F5] shadow-md ring-2 ring-[#78B8F5]/30 font-normal";
  }

  if (annualReturn >= 90) {
    // En Güçlü Yeşil (+100%+)
    return "bg-emerald-950/20 border-emerald-600/70 text-emerald-950 hover:bg-emerald-950/30";
  } else if (annualReturn >= 60) {
    // Güçlü Yeşil (+60% - +90%)
    return "bg-emerald-900/15 border-emerald-500/60 text-emerald-900 hover:bg-emerald-900/25";
  } else if (annualReturn >= 40) {
    // Orta Güçlü Yeşil (+40% - +60%)
    return "bg-emerald-800/12 border-emerald-400/50 text-emerald-900 hover:bg-emerald-800/20";
  } else if (annualReturn >= 25) {
    // Orta/Açık Yeşil (+25% - +40%)
    return "bg-emerald-700/8 border-emerald-300/40 text-emerald-800 hover:bg-emerald-700/15";
  } else if (annualReturn >= 15) {
    // Hafif Yeşil (+15% - +25%)
    return "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100/70";
  } else if (annualReturn > 0) {
    // Çok Hafif Yeşil (>0% - +15%)
    return "bg-emerald-50/40 border-emerald-100 text-emerald-700 hover:bg-emerald-50";
  } else if (annualReturn === 0) {
    return "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100";
  } else {
    return "bg-rose-50/80 border-rose-200/60 text-rose-800 hover:bg-rose-100/80";
  }
}

// SEKTÖR GETİRİ ROZETİ STİLİ
function getSectorReturnBadgeStyle(annualReturn: number, isSelected: boolean) {
  if (isSelected) {
    return "bg-white/20 text-white border-white/30";
  }
  if (annualReturn >= 90) {
    return "bg-emerald-700 text-white border-emerald-800 font-normal shadow-2xs";
  } else if (annualReturn >= 60) {
    return "bg-emerald-600 text-white border-emerald-700 font-normal shadow-2xs";
  } else if (annualReturn >= 40) {
    return "bg-emerald-500 text-white border-emerald-600 font-normal shadow-2xs";
  } else if (annualReturn >= 25) {
    return "bg-emerald-100 text-emerald-900 border-emerald-300 font-normal";
  } else if (annualReturn >= 15) {
    return "bg-emerald-50 text-emerald-800 border-emerald-200 font-bold";
  } else if (annualReturn > 0) {
    return "bg-slate-100 text-emerald-700 border-slate-200 font-bold";
  }
  return "bg-rose-100 text-rose-800 border-rose-200 font-bold";
}

// GÜNÜN ENLERİ & TABLO YAZI RENGİ HESAPLAYICI (KUTUSUZ - SADE YAZI)
function getChangeBadgeStyle(change: number) {
  if (change > 0) return "text-emerald-600 font-normal";
  if (change < 0) return "text-rose-600 font-normal";
  return "text-slate-500 font-bold";
}

export default function AssetsPage({
    middleSlot,
}: {
    middleSlot?: React.ReactNode;
} = {}) {
    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";
    const [selectedSector, setSelectedSector] = useState<string | null>(null);
    const [activeTopTab, setActiveTopTab] = useState<TopTab>('gainers');

    // CANLI BİST SCREENER VERİSİ (Aşağıdaki BIST Tarayıcısı ile 100% Senkron Tek Doğruluk Kaynağı)
    const [screenerStocks, setScreenerStocks] = useState<BistScreenerStockItem[]>(() => {
        const cached = getCached<BistScreenerStockItem[]>("public:bist:screener", { persistSession: true });
        return cached?.data || [];
    });
    const [bist100Quote, setBist100Quote] = useState<{ price: number; changePercent: number } | null>(() => {
        const cached = getCached<{ price: number; changePercent: number }>("public:finance:XU100", { persistSession: true });
        return cached?.data || null;
    });

    const stockSectionRef = useRef<HTMLDivElement>(null);

    // Canlı Piyasa Verisini Çek (Akıllı SWR Hafıza ile — dönüşte 0ms anında gösterir, arkadan sessizce yeniler)
    const fetchLivePrices = async (forceRefresh = false) => {
        const ttlMs = getLivePriceTtlMs(45_000, 10 * 60_000);
        try {
            const [screenerData, bist100Data] = await Promise.all([
                fetchWithSwr<BistScreenerStockItem[]>(
                    "public:bist:screener",
                    async () => {
                        const resScreener = await fetch("/api/bist/screener");
                        if (!resScreener.ok) return null;
                        const sJson = await resScreener.json();
                        return sJson && sJson.success && Array.isArray(sJson.data) ? sJson.data : null;
                    },
                    ttlMs,
                    { force: forceRefresh, persistSession: true }
                ),
                fetchWithSwr<{ price: number; changePercent: number }>(
                    "public:finance:XU100",
                    async () => {
                        const resBist100 = await fetch("/api/finance?symbols=XU100.IS");
                        if (!resBist100.ok) return null;
                        const json100 = await resBist100.json();
                        const q = json100 && Array.isArray(json100.results) ? json100.results[0] : null;
                        if (q && typeof q.regularMarketPrice === "number") {
                            return {
                                price: q.regularMarketPrice,
                                changePercent: q.regularMarketChangePercent || 0,
                            };
                        }
                        return null;
                    },
                    ttlMs,
                    { force: forceRefresh, persistSession: true }
                ),
            ]);

            if (screenerData && screenerData.length > 0) {
                setScreenerStocks(screenerData);
            }
            if (bist100Data) {
                setBist100Quote(bist100Data);
            }
        } catch (e) {
            console.error("Live market data fetch failed:", e);
        }
    };

    useEffect(() => {
        // İlk açılışta hafıza tazeyse ağa gitmeden 0ms gösterir; süresi dolduysa sessizce tazeler
        fetchLivePrices(false);
        const interval = setInterval(() => {
            if (typeof document === "undefined" || !document.hidden) fetchLivePrices(true);
        }, 60000);

        if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            const sec = params.get("sector");
            if (sec) {
                setSelectedSector(sec);
                setTimeout(() => {
                    stockSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                }, 400);
            }
        }

        return () => clearInterval(interval);
    }, []);

    // GÜNÜN ENLERİ (DOĞRUDAN AŞAĞIDAKİ BIST TARAYICI VERİSİNDEN DERLENMİŞ 100% TUTARLI LİSTE)
    const validScreenerItems = useMemo(() => {
        return screenerStocks.filter(s => s && typeof s.price === "number" && !isNaN(s.price) && s.price > 0);
    }, [screenerStocks]);

    const topGainers = useMemo(() => {
        if (validScreenerItems.length === 0) return [];
        return [...validScreenerItems]
            .filter(s => typeof s.changePercent === "number" && !isNaN(s.changePercent))
            .sort((a, b) => (b.changePercent ?? 0) - (a.changePercent ?? 0))
            .slice(0, 5)
            .map(s => {
                const high = s.high ?? 0;
                const low = s.low ?? 0;
                const price = s.price ?? 0;
                const rangePercent = (high > low && price >= low)
                    ? Math.max(0, Math.min(100, Math.round(((price - low) / (high - low)) * 100)))
                    : null;
                return {
                    symbol: s.symbol,
                    name: s.name || STOCK_NAMES[s.symbol] || s.symbol,
                    price,
                    change: s.changePercent ?? 0,
                    changeAbs: s.changeAbs ?? 0,
                    high,
                    low,
                    rangePercent,
                    sector: s.sector || "BIST",
                    volume: formatCompactNumber(s.volume)
                };
            });
    }, [validScreenerItems]);

    const topLosers = useMemo(() => {
        if (validScreenerItems.length === 0) return [];
        return [...validScreenerItems]
            .filter(s => typeof s.changePercent === "number" && !isNaN(s.changePercent))
            .sort((a, b) => (a.changePercent ?? 0) - (b.changePercent ?? 0))
            .slice(0, 5)
            .map(s => {
                const high = s.high ?? 0;
                const low = s.low ?? 0;
                const price = s.price ?? 0;
                const rangePercent = (high > low && price >= low)
                    ? Math.max(0, Math.min(100, Math.round(((price - low) / (high - low)) * 100)))
                    : null;
                return {
                    symbol: s.symbol,
                    name: s.name || STOCK_NAMES[s.symbol] || s.symbol,
                    price,
                    change: s.changePercent ?? 0,
                    changeAbs: s.changeAbs ?? 0,
                    high,
                    low,
                    rangePercent,
                    sector: s.sector || "BIST",
                    volume: formatCompactNumber(s.volume)
                };
            });
    }, [validScreenerItems]);

    const topVolumeStocks = useMemo(() => {
        if (validScreenerItems.length === 0) return [];
        return [...validScreenerItems]
            .sort((a, b) => (b.volume || 0) - (a.volume || 0))
            .slice(0, 5)
            .map(s => {
                const high = s.high ?? 0;
                const low = s.low ?? 0;
                const price = s.price ?? 0;
                const rangePercent = (high > low && price >= low)
                    ? Math.max(0, Math.min(100, Math.round(((price - low) / (high - low)) * 100)))
                    : null;
                return {
                    symbol: s.symbol,
                    name: s.name || STOCK_NAMES[s.symbol] || s.symbol,
                    price,
                    change: s.changePercent ?? 0,
                    changeAbs: s.changeAbs ?? 0,
                    high,
                    low,
                    rangePercent,
                    sector: s.sector || "BIST",
                    volume: formatCompactNumber(s.volume)
                };
            });
    }, [validScreenerItems]);

    const topMonthlyStocks = useMemo(() => {
        if (validScreenerItems.length === 0) return [];
        return [...validScreenerItems]
            .filter(s => typeof s.perf1M === 'number' && Number.isFinite(s.perf1M))
            .sort((a, b) => (b.perf1M ?? -9999) - (a.perf1M ?? -9999))
            .slice(0, 5)
            .map(s => ({
                symbol: s.symbol,
                name: s.name || STOCK_NAMES[s.symbol] || s.symbol,
                sector: s.sector || "BIST",
                perf1M: s.perf1M ?? 0,
                price: s.price ?? 0
            }));
    }, [validScreenerItems]);

    const monthlyMaxScale = useMemo(() => {
        const maxVal = Math.max(...topMonthlyStocks.map(s => Math.max(0, s.perf1M)), 20);
        return Math.ceil(maxVal / 20) * 20;
    }, [topMonthlyStocks]);

    // Sektör Tıklama & Tabloya Kaydırma
    const handleSectorClick = (sectorName: string) => {
        if (selectedSector === sectorName) {
            setSelectedSector(null);
        } else {
            setSelectedSector(sectorName);
        }
        setTimeout(() => {
            stockSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    };

    return (
        <div className="p-3 sm:p-5 md:p-6 min-h-screen bg-[#F8FAFC] dark:bg-[#02041A] space-y-6 w-full max-w-full overflow-x-clip">
            <div className="flex items-center justify-end">
                <PageTour pageKey="stocks" steps={STOCKS_TOUR_STEPS} />
            </div>
            
            {/* ========================================================================= */}
            {/* 1. BÖLÜM: ÜST YARI — AYLIK EN ÇOK KAZANDIRAN HİSSELER (CANLI) & GÜNÜN ENLERİ */}
            {/* ========================================================================= */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full items-stretch">
                
                {/* SOL WIDGET: AYLIK EN ÇOK KAZANDIRAN HİSSELER (CANLI 1A — İLK 5) */}
                <div
                    id="finai-stocks-monthly"
                    className="py-1 flex flex-col justify-between h-[360px] overflow-hidden"
                >
                    <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold text-[#0E1E38] tracking-tight leading-tight">
                                Aylık En Çok Kazandıran Hisseler
                            </h2>
                        </div>
                        <span className="text-[11px] font-medium text-slate-400">
                            İlk 5 • 1A Canlı
                        </span>
                    </div>

                    {/* GERÇEK KURUMSAL SÜTUN GRAFİĞİ (HİZALI %0 EKSENİ + DİNAMİK ETİKET) */}
                    <div className="flex-1 flex flex-col justify-end pt-6">
                        {/* Çizim Alanı (Plot Area): %0 alt taban çizgisi ile tam hizalı */}
                        <div className="relative h-[205px] pl-9 pr-2 border-b border-slate-300/90">
                            {/* Y-Ekseni Kılavuz Çizgileri */}
                            <div className="absolute inset-0 pl-9 pointer-events-none flex flex-col justify-between" aria-hidden="true">
                                {[1, 0.75, 0.5, 0.25, 0].map((ratio) => {
                                    const tick = Math.round(monthlyMaxScale * ratio);
                                    return (
                                        <div
                                            key={tick}
                                            className={cn(
                                                "relative w-full",
                                                ratio > 0 ? "border-t border-dashed border-slate-200" : ""
                                            )}
                                        >
                                            <span className="absolute -left-9 -top-2 w-8 text-right text-[10px] font-medium text-slate-400 tabular-nums">
                                                %{tick}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Sütunlar */}
                            <div className="relative z-10 grid grid-cols-5 gap-3 sm:gap-5 h-full items-end">
                                {topMonthlyStocks.length === 0 ? (
                                    Array.from({ length: 5 }).map((_, idx) => (
                                        <div key={`m-skel-${idx}`} className="h-full flex flex-col justify-end items-center animate-pulse">
                                            <div
                                                className="w-full max-w-[46px] rounded-t-lg bg-slate-200/80"
                                                style={{ height: `${80 - idx * 14}%` }}
                                            />
                                        </div>
                                    ))
                                ) : (
                                    topMonthlyStocks.map((stock, idx) => {
                                        const barPct = Math.max(8, Math.min(92, (Math.max(0, stock.perf1M) / monthlyMaxScale) * 100));
                                        const barHeightPx = Math.max(16, Math.round((barPct / 100) * 185));
                                        const isTopThree = idx < 3;

                                        return (
                                            <Link
                                                key={stock.symbol}
                                                href={`/varlik/${stock.symbol}`}
                                                title={`${stock.symbol} (${stock.name}): +%${stock.perf1M.toFixed(1).replace(".", ",")} (1A)`}
                                                className="group h-full flex flex-col justify-end items-center outline-none"
                                            >
                                                <div
                                                    style={{ height: `${barHeightPx}px` }}
                                                    className={cn(
                                                        "relative w-full max-w-[46px] rounded-t-lg transition-[height,filter,box-shadow] duration-300 shadow-xs group-hover:shadow-md group-hover:brightness-110",
                                                        isTopThree
                                                            ? "bg-gradient-to-t from-[#02041A] via-[#040989] to-[#2563EB]"
                                                            : "bg-gradient-to-t from-[#071B42] via-[#0E2B5D] to-[#3B82F6]"
                                                    )}
                                                >
                                                    <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[11px] font-bold text-[#0E1E38] group-hover:text-[#040989] tabular-nums whitespace-nowrap">
                                                        +%{stock.perf1M.toFixed(1).replace(".", ",")}
                                                    </span>
                                                </div>
                                            </Link>
                                        );
                                    })
                                )}
                            </div>
                        </div>

                        {/* X-Ekseni Etiketleri (%0 Çizgisinin Altında) */}
                        <div className="grid grid-cols-5 gap-3 sm:gap-5 pl-9 pr-2 pt-2.5">
                            {topMonthlyStocks.length === 0
                                ? Array.from({ length: 5 }).map((_, idx) => (
                                      <div key={`x-skel-${idx}`} className="flex flex-col items-center gap-1 animate-pulse">
                                          <div className="h-3 w-10 rounded bg-slate-200" />
                                          <div className="h-2.5 w-14 rounded bg-slate-100" />
                                      </div>
                                  ))
                                : topMonthlyStocks.map((stock) => (
                                      <Link
                                          key={`lbl-${stock.symbol}`}
                                          href={`/varlik/${stock.symbol}`}
                                          className="text-center min-w-0 group"
                                      >
                                          <p className="text-xs font-bold text-[#0E1E38] group-hover:text-[#040989] transition-colors truncate">
                                              {stock.symbol}
                                          </p>
                                          <p className="text-[10px] text-slate-400 truncate mt-0.5">
                                              {stock.sector}
                                          </p>
                                      </Link>
                                  ))}
                        </div>
                    </div>
                </div>

                {/* SAĞ WIDGET: GÜNÜN ENLERİ (FİNAİ MENÜ LACİVERT GRADYANI) */}
                <div
                    id="finai-stocks-movers"
                    className="relative bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white border border-white/15 rounded-2xl p-5 shadow-lg flex flex-col justify-between h-[360px] overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-b from-white/[0.08] to-transparent pointer-events-none" />
                    {/* BAŞLIK VE SEKMELER */}
                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-3">
                        <h2 className="text-base font-semibold text-white tracking-tight leading-tight">Günün Enleri</h2>

                        {/* SEKMELER: Kutusuz Minimalist Editoryal Menü */}
                        <div className="flex items-center gap-4 sm:gap-6 self-start sm:self-auto">
                            <button
                                onClick={() => setActiveTopTab('gainers')}
                                className={cn(
                                    "text-xs py-2 md:py-0 md:pb-1 transition-all flex items-center gap-1.5 border-b-2",
                                    activeTopTab === 'gainers' 
                                        ? "border-white text-white font-bold" 
                                        : "border-transparent text-slate-400 hover:text-slate-200 font-medium"
                                )}
                            >
                                <TrendingUp className={cn("w-3.5 h-3.5", activeTopTab === 'gainers' ? "text-emerald-400" : "text-slate-400")} />
                                Kazandıranlar
                            </button>
                            <button
                                onClick={() => setActiveTopTab('losers')}
                                className={cn(
                                    "text-xs py-2 md:py-0 md:pb-1 transition-all flex items-center gap-1.5 border-b-2",
                                    activeTopTab === 'losers' 
                                        ? "border-white text-white font-bold" 
                                        : "border-transparent text-slate-400 hover:text-slate-200 font-medium"
                                )}
                            >
                                <TrendingDown className={cn("w-3.5 h-3.5", activeTopTab === 'losers' ? "text-rose-400" : "text-slate-400")} />
                                Kaybettirenler
                            </button>
                            <button
                                onClick={() => setActiveTopTab('volume')}
                                className={cn(
                                    "text-xs py-2 md:py-0 md:pb-1 transition-all flex items-center gap-1.5 border-b-2",
                                    activeTopTab === 'volume' 
                                        ? "border-white text-white font-bold" 
                                        : "border-transparent text-slate-400 hover:text-slate-200 font-medium"
                                )}
                            >
                                <Flame className={cn("w-3.5 h-3.5", activeTopTab === 'volume' ? "text-amber-400" : "text-slate-400")} />
                                Hacim
                            </button>
                        </div>
                    </div>

                    {/* İÇERİK LİSTESİ (EŞİT ARALIKLI %40-%20-%20-%20 GRİD - TAM DENGELİ) */}
                    <div className="relative z-10 flex-1 flex flex-col justify-between divide-y divide-white/10 pt-1">
                        {(() => {
                            const list = activeTopTab === 'gainers' ? topGainers : activeTopTab === 'losers' ? topLosers : topVolumeStocks;

                            if (list.length === 0) {
                                return Array.from({ length: 5 }).map((_, idx) => (
                                    <div
                                        key={`top-skeleton-${idx}`}
                                        className="flex items-center py-2 px-2 animate-pulse text-xs"
                                    >
                                        <div className="w-[40%] flex items-center gap-3 min-w-0 pr-3">
                                            <span className="font-mono text-[11px] font-semibold text-white/30 w-5 text-center">
                                                {String(idx + 1).padStart(2, '0')}
                                            </span>
                                            <div className="w-7 h-7 rounded-full bg-white/15 shrink-0" />
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="h-3 w-16 bg-white/15 rounded" />
                                                <div className="h-2 w-28 bg-white/10 rounded" />
                                            </div>
                                        </div>
                                        <div className="w-[20%] flex flex-col items-end pr-2 space-y-1">
                                            <div className="h-3 w-12 bg-white/15 rounded" />
                                            <div className="h-2 w-10 bg-white/10 rounded" />
                                        </div>
                                        <div className="w-[20%] flex flex-col items-end pr-2 space-y-1">
                                            <div className="h-3 w-12 bg-white/15 rounded" />
                                            <div className="h-2 w-8 bg-white/10 rounded" />
                                        </div>
                                        <div className="w-[20%] flex flex-col items-end space-y-1">
                                            <div className="h-3 w-14 bg-white/15 rounded" />
                                            <div className="h-2 w-10 bg-white/10 rounded" />
                                        </div>
                                    </div>
                                ));
                            }

                            return list.map((item, idx) => {
                                const isPos = item.change > 0;
                                const isNeg = item.change < 0;
                                return (
                                    <Link 
                                        key={item.symbol} 
                                        href={`/varlik/${item.symbol}`}
                                        className="flex items-center py-1.5 px-2 -mx-2 rounded-lg hover:bg-white/[0.08] transition-all text-xs group cursor-pointer"
                                    >
                                        {/* SÜTUN 1: Sıralama + Logo + Kod/İsim (%40) */}
                                        <div className="w-[40%] flex items-center gap-2.5 sm:gap-3 min-w-0 pr-3">
                                            <span className="font-mono text-[11px] font-semibold text-slate-400 group-hover:text-sky-300 w-5 shrink-0 text-center">
                                                {String(idx + 1).padStart(2, '0')}
                                            </span>
                                            <StockLogo symbol={item.symbol} className="w-7 h-7 rounded-full ring-1 ring-white/20 shadow-2xs shrink-0 bg-white" />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-bold text-white text-xs leading-tight group-hover:text-sky-300 transition-colors">
                                                        {item.symbol}
                                                    </span>
                                                    <span className="text-[10px] text-blue-200/70 truncate max-w-[110px] hidden sm:inline font-normal">
                                                        • {item.sector}
                                                    </span>
                                                </div>
                                                <span className="text-[10px] text-slate-400 block truncate max-w-[130px] sm:max-w-[190px] mt-0.5 font-normal leading-tight">
                                                    {item.name}
                                                </span>
                                            </div>
                                        </div>

                                        {/* SÜTUN 2: Net TL Değişimi (%20 - Eşit Aralık) */}
                                        <div className="w-[20%] flex flex-col items-end pr-2 text-right">
                                            <span className={cn(
                                                "font-semibold tabular-nums text-xs sm:text-sm",
                                                isPos ? "text-emerald-400" : isNeg ? "text-rose-400" : "text-slate-300"
                                            )}>
                                                {item.changeAbs !== 0 
                                                    ? (item.changeAbs > 0 ? `+₺${item.changeAbs.toFixed(2)}` : `-₺${Math.abs(item.changeAbs).toFixed(2)}`)
                                                    : "₺0.00"}
                                            </span>
                                            <span className="text-[9px] text-slate-400 font-normal">Net Fark</span>
                                        </div>

                                        {/* SÜTUN 3: Güncel Fiyat (%20 - Eşit Aralık) */}
                                        <div className="w-[20%] flex flex-col items-end pr-2 text-right">
                                            <span className="font-bold text-white text-xs sm:text-sm tabular-nums">
                                                ₺{item.price.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </span>
                                            <span className="text-[9px] text-slate-400 font-normal">Fiyat</span>
                                        </div>

                                        {/* SÜTUN 4: Değişim / Hacim (%20 - Eşit Aralık) */}
                                        <div className="w-[20%] flex flex-col items-end text-right">
                                            {activeTopTab === 'volume' ? (
                                                <>
                                                    <span className="font-bold text-xs sm:text-sm text-white tabular-nums whitespace-nowrap">
                                                        {item.volume}
                                                    </span>
                                                    <span className="text-[9px] text-slate-400 font-normal">Hacim</span>
                                                </>
                                            ) : (
                                                <>
                                                    <span className={cn(
                                                        "font-bold text-xs sm:text-sm tabular-nums whitespace-nowrap",
                                                        isPos ? "text-emerald-400" : isNeg ? "text-rose-400" : "text-slate-300"
                                                    )}>
                                                        {isPos ? `+${item.change.toFixed(2)}%` : `${item.change.toFixed(2)}%`}
                                                    </span>
                                                    <span className="text-[9px] text-slate-400 font-normal">Değişim</span>
                                                </>
                                            )}
                                        </div>
                                    </Link>
                                );
                            });
                        })()}
                    </div>
                </div>
            </div>


            {/* ========================================================================= */}
            {/* OPSİYONEL ORTA SLOT (2026/3Ç BİLANÇO LİDERLERİ) */}
            {/* ========================================================================= */}
            {middleSlot}

            {/* ========================================================================= */}
            {/* 3. BÖLÜM: BIST HİSSE TARAYICISI — KUTUSUZ (FRAMELESS)                     */}
            {/* ========================================================================= */}
            <div
                id="finai-stocks-screener"
                ref={stockSectionRef}
                className="w-full relative pt-2"
            >
                <TradingViewScreenerWidget
                    market="turkey"
                    screenerType="stock"
                    columns="overview"
                    screen="volume_leaders"
                    theme={isDark ? "dark" : "light"}
                    height={720}
                    externalSector={selectedSector}
                    onSectorChange={setSelectedSector}
                    onDataLoaded={setScreenerStocks}
                />
            </div>
        </div>
    );
}
