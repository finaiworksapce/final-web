import { permanentRedirect } from "next/navigation";

export default function LegacyDashboardNewsRedirect() {
  permanentRedirect("/haberler");
}
