/**
 * FinAI Sector Categorizer - Stage 2.1A
 * Complete BIST Equity Universe Sector Categorization & Unsupported Metric Mapper
 */

import { SectorCategory, SectorInfo } from '@/types/financials';
import { getCanonicalSector, isEtfOrCertificate } from '@/lib/canonical-sectors';

const KNOWN_BANKS = new Set([
  'GARAN', 'AKBNK', 'YKBNK', 'ISCTR', 'VAKBN', 'HALKB', 'TSKB', 'ALBRK', 'SKBNK', 'ICBCT', 'QNBFK', 'QNBTR', 'KLNMA', 'ENPRA', 'ISBTR'
]);

const KNOWN_INSURANCE = new Set([
  'ANHYT', 'ANSGR', 'AGESA', 'AKGRT', 'RAYSG', 'TURSG', 'GARFA', 'RAYAS'
]);

const KNOWN_FINANCIAL_INTERMEDIARY = new Set([
  'GEDIK', 'ISMEN', 'INFO', 'TERA', 'OSMEN', 'A1CAP', 'GLBMD', 'SKYMD', 'GRNYO', 'VKFYO', 'EUYO', 'EUKYO', 'ETYAT', 'ATLAS', 'LIDFA', 'VAKFA', 'SEKFK', 'DSTKF', 'SMRVA', 'ISFIN'
]);

const KNOWN_HOLDINGS = new Set([
  'KCHOL', 'SAHOL', 'DOHOL', 'AGHOL', 'BERA', 'TKFEN', 'ENKAI', 'GSDHO', 'INVEO', 
  'ECZYT', 'IEYHO', 'DUNYH', 'POLHO', 'INVES', 'HEDEF', 'UNLU', 'DERHL', 'VERUS', 
  'OTTO', 'AVHOL', 'DENGE', 'GLRYH', 'IHYAY', 'LRSHO', 'TAVHL', 'UFUK', 'MARKA', 
  'YESIL', 'METRO', 'BRYAT', 'RALYH', 'GLYHO', 'IHLAS', 'LYDHO', 'TRCAS', 'ALARK', 
  'TEHOL', 'ECILC', 'NTHOL', 'SISE', 'PAHOL', 'BINHO', 'GRTHO', 'KLRHO', 'MZHLD', 
  'TRHOL', 'COSMO', 'AKYHO', 'BULGS', 'VERTU', 'HDFGS', 'PRDGS', 'EUHOL', 'HUBVC', 
  'ISGSY', 'ATSYH'
]);

const KNOWN_ENERGY = new Set([
  'TUPRS', 'AKSEN', 'ASTOR', 'BIOEN', 'GWIND', 'CWENE', 'EUPWR', 'AYDEM', 'CANTE',
  'ENJSA', 'NATEN', 'ESEN', 'AHGAZ', 'ENERY', 'TATEN', 'IZENR', 'A1YEN', 'MOGAN',
  'ENTRA', 'CATES', 'BESTE', 'ARFYE', 'ECOGR', 'KLYPV', 'ENDAE', 'BIGEN', 'ZEDUR',
  'AKENR', 'AYEN', 'ZOREN', 'PAMEL', 'AKSUE', 'HUNER', 'MAGEN', 'CONSE', 'SMRTG', 
  'ODAS', 'LYDYE', 'MASFN', 'VEYAS'
]);

const KNOWN_TELECOM = new Set([
  'TCELL', 'TTKOM'
]);

const KNOWN_TRANSPORTATION = new Set([
  'THYAO', 'PGSUS', 'TAVHL', 'CLEBI', 'GSDDE', 'RYSAS', 'HOROZ', 'HRKET', 'PASEU', 'GRSEL', 'TUREX', 'BEYAZ', 'LIDER', 'TLMAN'
]);

const KNOWN_RETAIL = new Set([
  'BIMAS', 'MGROS', 'SOKM', 'MAVI', 'TKNSA', 'CRFSA', 'EBEBK', 'SUWEN', 'GMTAS', 'KIMMR', 'GENIL', 'ARZUM', 'VAKKO', 'MEPET', 'BIZIM', 'ADESE', 'KOTON', 'SEGMN', 'EFOR', 'ALKLC', 'MOPAS', 'DAGI', 'VANGD', 'PSDTC', 'CITAS'
]);

const KNOWN_TECH = new Set([
  'ASELS', 'MIATK', 'REEDR', 'ARDYZ', 'LOGO', 'PATEK', 'FORTE', 'SDTTR', 'MCARD', 'EMPAE',
  'NETCD', 'DOFRB', 'BINBN', 'ONRYT', 'ALTNY', 'ODINE', 'AZTEK', 'OBASE', 'HTTBT', 'MOBTL',
  'MANAS', 'VBTYZ', 'EDATA', 'ATATP', 'PENTA', 'MTRKS', 'PAPIL', 'SMART', 'KFEIN', 'FONET',
  'KRONT', 'DESPC', 'KAREL', 'INGRM', 'DGATE', 'PKART', 'INDES', 'ARENA', 'LINK', 'ALCTL', 
  'ESCOM', 'KRON', 'NETAS', 'INTET'
]);

const KNOWN_AUTOMOTIVE = new Set([
  'FROTO', 'TOASO', 'TTRAK', 'ASUZU', 'KARSN', 'DOAS', 'TMSN', 'BFREN', 'JANTS', 'PARSN', 'DITAS', 'DOKTA'
]);

const KNOWN_FOOD = new Set([
  'CCOLA', 'AEFES', 'ULKER', 'BANVT', 'TATGD', 'YYLGD', 'SOKE', 'GOLDA', 'AKHAN', 'MEYSU',
  'BALSU', 'ARMGD', 'DURKN', 'CEMZY', 'GUNDG', 'SEGMN', 'EFOR', 'ALKLC', 'OBAMS', 'BORSK',
  'DMRGD', 'OFSYM', 'ATAKP', 'KAYSE', 'EKSUN', 'GOKNR', 'OZSUB', 'KRVGD', 'FADE', 'AVOD',
  'PENGD', 'KNFRT', 'FRIGO', 'TUKAS', 'MERKO', 'DARDL', 'BESLR', 'TBORG', 'PINSU', 'PETUN', 
  'PNSUT', 'ERSU', 'OYLUM', 'KRSTL', 'BYDNR', 'BIGCH', 'TABGD'
]);

const KNOWN_HEALTH = new Set([
  'DEVA', 'GENIL', 'MPARK', 'MEDTR', 'ECILC', 'TNZTP', 'EGEPO', 'ONCSM', 'RTALB', 'LKMNH', 'TRILC', 'ANGEN'
]);

const KNOWN_CONSTRUCTION = new Set([
  'OYAKC', 'CIMSA', 'BUCIM', 'NUHCM', 'ENKAI', 'BOBET', 'LMKDC', 'KLSER', 'BIENY', 'QUAGR',
  'BSOKE', 'CMBTN', 'AKCNS', 'BTCIM', 'GOLTS', 'AFYON', 'KONYA', 'USAK', 'DAPGM', 'BRLSM', 
  'GESAN', 'SANEL', 'YAYLA', 'TURGG', 'KUYAS', 'UCAYM', 'AKFIS', 'GLRMK', 'EGSER', 'KUTPO', 
  'CGCAM', 'BATI', 'BASCM', 'ALBTN', 'YBTAS'
]);

const KNOWN_ETFS = new Set([
  'Z30KE', 'ZPBDL', 'USDTR', 'ZPLIB', 'ZRE20', 'GMSTR', 'OPT25', 'OPK30', 'OPTLR', 'ZPT10', 'ZSR25', 'ISGLK', 'DMLKT'
]);

/**
 * Normalizes ticker symbol to uppercase without suffixes like .IS
 */
export function normalizeSymbol(symbol: string): string {
  if (!symbol) return '';
  return symbol.toUpperCase().replace(/\.IS$/, '').trim();
}

/**
 * Classifies a stock symbol into a normalized SectorCategory & builds SectorInfo
 */
export function getSectorCategory(symbol: string, _customSectorName?: string): SectorInfo {
  const cleanSym = normalizeSymbol(symbol);
  const isEtf = isEtfOrCertificate(cleanSym);
  const canonical = isEtf ? null : getCanonicalSector(cleanSym);

  const category: SectorCategory = isEtf ? 'OTHER' : (canonical?.category || 'INDUSTRIAL');
  const displayName = isEtf
    ? 'Borsa Yatırım Fonu / Sertifika'
    : (canonical?.name || 'Sınai & Üretim');

  const isFinancialInstitution = category === 'BANK' || category === 'INSURANCE';
  const isREIT = category === 'REIT';
  const isHolding = category === 'HOLDING';
  const isIndustrial = !isFinancialInstitution && !isREIT && !isHolding && category !== 'OTHER';

  // Build list of metrics that cannot/should not be calculated for this sector
  const unsupportedMetrics: string[] = [];

  if (category === 'BANK') {
    unsupportedMetrics.push(
      'netDebt',
      'netDebtToEBITDA',
      'currentRatio',
      'quickRatio',
      'ebitda',
      'ebitdaMargin',
      'grossProfitMargin',
      'operatingMargin',
      'inventoryTurnover',
      'receivablesTurnover'
    );
  } else if (category === 'INSURANCE') {
    unsupportedMetrics.push(
      'netDebt',
      'netDebtToEBITDA',
      'currentRatio',
      'quickRatio',
      'ebitda',
      'ebitdaMargin',
      'grossProfitMargin'
    );
  } else if (category === 'REIT') {
    unsupportedMetrics.push(
      'currentRatio',
      'quickRatio',
      'netDebtToEBITDA'
    );
  } else if (category === 'OTHER') {
    unsupportedMetrics.push(
      'netDebt',
      'netDebtToEBITDA',
      'ebitda',
      'currentRatio'
    );
  }

  return {
    category,
    displayName,
    isFinancialInstitution,
    isREIT,
    isHolding,
    isIndustrial,
    unsupportedMetrics
  };
}
