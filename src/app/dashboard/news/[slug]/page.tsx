import { permanentRedirect } from "next/navigation";

export default async function LegacyDashboardNewsDetailRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  permanentRedirect(`/haberler/${slug}`);
}
