/**
 * FinAi Merkezi Daire / Donut Grafik Renk Paleti
 * Tüm daire grafiklerinde birbirinden net ayrışan ana renkler kullanılır.
 */

export const FINAI_PIE_COLORS: readonly string[] = [
  "#2563EB", // Mavi
  "#DC2626", // Kırmızı
  "#EAB308", // Sarı
  "#16A34A", // Yeşil
  "#EA580C", // Turuncu
  "#7C3AED", // Mor
  "#0891B2", // Turkuaz
  "#DB2777", // Pembe
  "#475569", // Gri (Diğer)
  "#0F766E", // Koyu Yeşil
];

export const FINAI_PIE_COLORS_DARK: readonly string[] = [
  "#3B82F6", // Mavi
  "#EF4444", // Kırmızı
  "#FACC15", // Sarı
  "#22C55E", // Yeşil
  "#F97316", // Turuncu
  "#8B5CF6", // Mor
  "#06B6D4", // Turkuaz
  "#EC4899", // Pembe
  "#94A3B8", // Gri (Diğer)
  "#14B8A6", // Koyu Yeşil
];

/**
 * Varlık sınıfı bazlı anlamlı sabit renk eşleştirmesi
 */
export const ASSET_CLASS_COLORS: Record<string, string> = {
  STOCK: "#2563EB", // Mavi (Hisse)
  GOLD: "#EAB308",  // Sarı (Altın)
  CASH: "#16A34A",  // Yeşil (Nakit)
  FUND: "#7C3AED",  // Mor (Fon)
  CRYPTO: "#EA580C", // Turuncu (Kripto)
};

export const ASSET_CLASS_COLORS_DARK: Record<string, string> = {
  STOCK: "#3B82F6",
  GOLD: "#FACC15",
  CASH: "#22C55E",
  FUND: "#8B5CF6",
  CRYPTO: "#F97316",
};

export function getPieColor(index: number, isDark = false): string {
  const palette = isDark ? FINAI_PIE_COLORS_DARK : FINAI_PIE_COLORS;
  return palette[index % palette.length];
}

export function getAssetClassColor(type: string, fallbackIndex = 0, isDark = false): string {
  const map = isDark ? ASSET_CLASS_COLORS_DARK : ASSET_CLASS_COLORS;
  return map[type?.toUpperCase()] ?? getPieColor(fallbackIndex, isDark);
}
