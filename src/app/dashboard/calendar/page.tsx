import { permanentRedirect } from "next/navigation";

export default async function LegacyDashboardCalendarRedirect({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; focus?: string }>;
}) {
  const sp = await searchParams;
  const raw = (sp?.type || sp?.focus || "").toLowerCase();

  if (raw === "economic" || raw === "ekonomik") permanentRedirect("/takvim/ekonomi");
  if (raw === "dividend" || raw === "dividends" || raw === "temettu")
    permanentRedirect("/takvim/temettu");
  if (raw === "earnings" || raw === "earning" || raw === "bilanco")
    permanentRedirect("/takvim/bilanco");
  if (raw === "ipo" || raw === "halka-arz") permanentRedirect("/takvim/halka-arz");
  if (raw === "capital" || raw === "sermaye" || raw === "sermaye-artirimi")
    permanentRedirect("/takvim/sermaye-artirimi");

  permanentRedirect("/takvim");
}
