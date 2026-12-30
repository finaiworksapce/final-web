/**
 * FinAi Merkezi Daire / Donut Grafik Renk Paleti
 * Doygunluğu dengelenmiş seçkin ana renklerden (mavi, kırmızı, sarı)
 * kademeli olarak ara renklere (yeşil, amber, mor, petrol, indigo, mürdüm) geçer.
 */

export const FINAI_PIE_COLORS: readonly string[] = [
  "#1B3B8C", // Ana Renk: Derin Safir Mavi
  "#9E2A3B", // Ana Renk: Yakut / Bordo Kırmızı
  "#C69738", // Ana Renk: Sıcak Altın Sarısı
  "#1F6E58", // Ara Renk: Zümrüt Yeşili
  "#C2652E", // Ara Renk: Yanık Amber / Turuncu
  "#5B3E8E", // Ara Renk: Kraliyet Moru
  "#1C6E7D", // Ara Renk: Derin Petrol / Turkuaz
  "#3F5AA8", // Ara Renk: Çelik İndigo
  "#8C3B66", // Ara Renk: Mürdüm / Koyu Gül
  "#52627A", // Nötr: Kurumsal Arduvaz (Diğer)
];

export const FINAI_PIE_COLORS_DARK: readonly string[] = [
  "#476CD4", // Ana Renk: Safir Mavi (Dark)
  "#C94C5F", // Ana Renk: Yakut Kırmızı (Dark)
  "#DFB354", // Ana Renk: Altın Sarısı (Dark)
  "#379B7E", // Ara Renk: Zümrüt Yeşili (Dark)
  "#DF8248", // Ara Renk: Amber / Turuncu (Dark)
  "#8668BA", // Ara Renk: Kraliyet Moru (Dark)
  "#3B99AA", // Ara Renk: Petrol / Turkuaz (Dark)
  "#6680CF", // Ara Renk: Çelik İndigo (Dark)
  "#B55E8B", // Ara Renk: Mürdüm (Dark)
  "#7C8FA8", // Nötr: Arduvaz (Dark)
];

/**
 * Varlık sınıfı bazlı anlamlı sabit renk eşleştirmesi
 */
export const ASSET_CLASS_COLORS: Record<string, string> = {
  STOCK: "#1B3B8C", // Derin Safir Mavi (Hisse)
  GOLD: "#C69738",  // Sıcak Altın Sarısı (Altın)
  CASH: "#1F6E58",  // Zümrüt Yeşili (Nakit)
  FUND: "#5B3E8E",  // Kraliyet Moru (Fon)
  CRYPTO: "#C2652E", // Yanık Amber / Turuncu (Kripto)
};

export const ASSET_CLASS_COLORS_DARK: Record<string, string> = {
  STOCK: "#476CD4",
  GOLD: "#DFB354",
  CASH: "#379B7E",
  FUND: "#8668BA",
  CRYPTO: "#DF8248",
};

export function getPieColor(index: number, isDark = false): string {
  const palette = isDark ? FINAI_PIE_COLORS_DARK : FINAI_PIE_COLORS;
  return palette[index % palette.length];
}

export function getAssetClassColor(type: string, fallbackIndex = 0, isDark = false): string {
  const map = isDark ? ASSET_CLASS_COLORS_DARK : ASSET_CLASS_COLORS;
  return map[type?.toUpperCase()] ?? getPieColor(fallbackIndex, isDark);
}
