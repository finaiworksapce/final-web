import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.resolve(__dirname, "../src/data/bist-indices.json");

/**
 * Resmi Borsa İstanbul (BIST) Endeks Kataloğu — Türkçe Ad, Kategori ve Sıralama Önceliği
 */
const OFFICIAL_BIST_INDICES = [
  // 1. Ana Endeksler
  { code: "XU030", name: "BIST 30", category: "Ana Endeksler" },
  { code: "XU050", name: "BIST 50", category: "Ana Endeksler" },
  { code: "XU100", name: "BIST 100", category: "Ana Endeksler" },
  { code: "XUTUM", name: "BIST Tüm", category: "Ana Endeksler" },
  { code: "XTUMY", name: "BIST Tüm-100", category: "Ana Endeksler" },
  { code: "XYUZO", name: "BIST 100-30", category: "Ana Endeksler" },
  { code: "XELOT", name: "BIST 50-30", category: "Ana Endeksler" },
  { code: "XYLDZ", name: "BIST Yıldız", category: "Ana Endeksler" },
  { code: "XBANA", name: "BIST Ana", category: "Ana Endeksler" },
  { code: "XLBNK", name: "BIST Likit Banka", category: "Ana Endeksler" },
  { code: "X10XB", name: "BIST Banka Dışı Likit 10", category: "Ana Endeksler" },

  // 2. Katılım & Tematik Endeksler
  { code: "XK030", name: "BIST Katılım 30", category: "Katılım & Tematik" },
  { code: "XK050", name: "BIST Katılım 50", category: "Katılım & Tematik" },
  { code: "XK100", name: "BIST Katılım 100", category: "Katılım & Tematik" },
  { code: "XKTUM", name: "BIST Katılım Tüm", category: "Katılım & Tematik" },
  { code: "XKTMT", name: "BIST Katılım Temettü", category: "Katılım & Tematik" },
  { code: "XSRDK", name: "BIST Katılım Sürdürülebilirlik", category: "Katılım & Tematik" },
  { code: "XTM25", name: "BIST Temettü 25", category: "Katılım & Tematik" },
  { code: "XTMTU", name: "BIST Temettü", category: "Katılım & Tematik" },
  { code: "XSD25", name: "BIST Sürdürülebilirlik 25", category: "Katılım & Tematik" },
  { code: "XUSRD", name: "BIST Sürdürülebilirlik", category: "Katılım & Tematik" },
  { code: "XKURY", name: "BIST Kurumsal Yönetim", category: "Katılım & Tematik" },
  { code: "XHARZ", name: "BIST Halka Arz", category: "Katılım & Tematik" },
  { code: "XKOBI", name: "BIST KOBİ Sanayi", category: "Katılım & Tematik" },

  // 3. Sektör Endeksleri
  { code: "XBANK", name: "BIST Banka", category: "Sektör Endeksleri" },
  { code: "XUSIN", name: "BIST Sınai", category: "Sektör Endeksleri" },
  { code: "XUMAL", name: "BIST Mali", category: "Sektör Endeksleri" },
  { code: "XUHIZ", name: "BIST Hizmetler", category: "Sektör Endeksleri" },
  { code: "XUTEK", name: "BIST Teknoloji", category: "Sektör Endeksleri" },
  { code: "XHOLD", name: "BIST Holding ve Yatırım", category: "Sektör Endeksleri" },
  { code: "XGMYO", name: "BIST Gayrimenkul Yatırım Ortaklıkları", category: "Sektör Endeksleri" },
  { code: "XELKT", name: "BIST Elektrik", category: "Sektör Endeksleri" },
  { code: "XULAS", name: "BIST Ulaştırma", category: "Sektör Endeksleri" },
  { code: "XGIDA", name: "BIST Gıda, İçecek", category: "Sektör Endeksleri" },
  { code: "XKMYA", name: "BIST Kimya, Petrol, Plastik", category: "Sektör Endeksleri" },
  { code: "XMANA", name: "BIST Metal Ana", category: "Sektör Endeksleri" },
  { code: "XMESY", name: "BIST Metal Eşya, Makine", category: "Sektör Endeksleri" },
  { code: "XTCRT", name: "BIST Ticaret", category: "Sektör Endeksleri" },
  { code: "XTRZM", name: "BIST Turizm", category: "Sektör Endeksleri" },
  { code: "XTEKS", name: "BIST Tekstil, Deri", category: "Sektör Endeksleri" },
  { code: "XBLSM", name: "BIST Bilişim", category: "Sektör Endeksleri" },
  { code: "XINSA", name: "BIST İnşaat", category: "Sektör Endeksleri" },
  { code: "XMADN", name: "BIST Madencilik", category: "Sektör Endeksleri" },
  { code: "XSGRT", name: "BIST Sigorta", category: "Sektör Endeksleri" },
  { code: "XILTM", name: "BIST İletişim", category: "Sektör Endeksleri" },
  { code: "XTAST", name: "BIST Taş, Toprak", category: "Sektör Endeksleri" },
  { code: "XKAGT", name: "BIST Orman, Kağıt, Basım", category: "Sektör Endeksleri" },
  { code: "XAKUR", name: "BIST Aracı Kurumlar", category: "Sektör Endeksleri" },
  { code: "XFINK", name: "BIST Finansal Kiralama, Faktoring", category: "Sektör Endeksleri" },
  { code: "XYORT", name: "BIST Menkul Kıymet Yatırım Ortaklıkları", category: "Sektör Endeksleri" },
  { code: "XSPOR", name: "BIST Spor", category: "Sektör Endeksleri" },

  // 4. Şehir Endeksleri
  { code: "XSIST", name: "BIST İstanbul", category: "Şehir Endeksleri" },
  { code: "XSANK", name: "BIST Ankara", category: "Şehir Endeksleri" },
  { code: "XSIZM", name: "BIST İzmir", category: "Şehir Endeksleri" },
  { code: "XSKOC", name: "BIST Kocaeli", category: "Şehir Endeksleri" },
  { code: "XSBUR", name: "BIST Bursa", category: "Şehir Endeksleri" },
  { code: "XSKAY", name: "BIST Kayseri", category: "Şehir Endeksleri" },
  { code: "XSBAL", name: "BIST Balıkesir", category: "Şehir Endeksleri" },
  { code: "XSMNS", name: "BIST Manisa", category: "Şehir Endeksleri" },
  { code: "XSTKR", name: "BIST Tekirdağ", category: "Şehir Endeksleri" },
  { code: "XSKON", name: "BIST Konya", category: "Şehir Endeksleri" },
  { code: "XSADA", name: "BIST Adana", category: "Şehir Endeksleri" },
  { code: "XSANT", name: "BIST Antalya", category: "Şehir Endeksleri" },
  { code: "XSAYD", name: "BIST Aydın", category: "Şehir Endeksleri" },
  { code: "XSDNZ", name: "BIST Denizli", category: "Şehir Endeksleri" }
];

async function run() {
  console.log("[sync-bist-indices] Fetching live BIST index constituents...");
  const res = await fetch("https://scanner.tradingview.com/turkey/scan", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "Mozilla/5.0"
    },
    body: JSON.stringify({
      markets: ["turkey"],
      columns: ["name", "indexes.tr"],
      range: [0, 1200]
    })
  });

  if (!res.ok) {
    throw new Error(`TradingView scanner HTTP ${res.status}`);
  }

  const json = await res.json();
  const rows = json?.data || [];
  const membersByCode = new Map();

  for (const row of rows) {
    const [rawSym, idxs] = row?.d || [];
    const sym = String(rawSym || "").toUpperCase().trim();
    if (!sym || !Array.isArray(idxs)) continue;

    for (const item of idxs) {
      const proname = String(item?.proname || "").trim();
      if (!proname.startsWith("BIST:")) continue;
      const code = proname.replace(/^BIST:/, "").toUpperCase();
      if (!membersByCode.has(code)) {
        membersByCode.set(code, new Set());
      }
      membersByCode.get(code).add(sym);
    }
  }

  // Load previous snapshot to track weekly additions/removals
  let prevMap = new Map();
  if (fs.existsSync(OUTPUT_PATH)) {
    try {
      const prev = JSON.parse(fs.readFileSync(OUTPUT_PATH, "utf8"));
      for (const idx of prev.indices || []) {
        prevMap.set(idx.code, new Set(idx.symbols || []));
      }
    } catch {
      // ignore corrupted previous file
    }
  }

  const indices = [];
  const weeklyChanges = [];

  for (const def of OFFICIAL_BIST_INDICES) {
    const set = membersByCode.get(def.code);
    if (!set || set.size === 0) continue;

    const symbols = [...set].sort();
    indices.push({
      code: def.code,
      name: def.name,
      category: def.category,
      count: symbols.length,
      symbols
    });

    if (prevMap.has(def.code)) {
      const oldSet = prevMap.get(def.code);
      const added = symbols.filter((s) => !oldSet.has(s));
      const removed = [...oldSet].filter((s) => !set.has(s)).sort();
      if (added.length > 0 || removed.length > 0) {
        weeklyChanges.push({ code: def.code, name: def.name, added, removed });
      }
    }
  }

  const payload = {
    updatedAt: new Date().toISOString(),
    source: "BIST Resmi Endeks Bileşenleri (Haftalık Otomatik Senkron)",
    totalIndices: indices.length,
    lastWeeklyChanges: weeklyChanges,
    indices
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");

  console.log(
    `[sync-bist-indices] Saved ${indices.length} official BIST indices to src/data/bist-indices.json.`
  );
  if (weeklyChanges.length > 0) {
    console.log("[sync-bist-indices] Detected changes in", weeklyChanges.length, "indices:");
    for (const c of weeklyChanges) {
      console.log(`  - ${c.code} (${c.name}): +[${c.added.join(",")}] -[${c.removed.join(",")}]`);
    }
  } else {
    console.log("[sync-bist-indices] Initial sync or zero membership changes since last run.");
  }
}

run().catch((err) => {
  console.error("[sync-bist-indices] FAILED:", err);
  process.exit(1);
});
