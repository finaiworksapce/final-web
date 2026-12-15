import { permanentRedirect } from "next/navigation";

export default async function LegacyDashboardVarlikRedirect({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol } = await params;
  permanentRedirect(`/varlik/${symbol}`);
}
