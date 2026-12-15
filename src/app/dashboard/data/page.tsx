import { permanentRedirect } from "next/navigation";

export default function LegacyDashboardDataRedirect() {
  permanentRedirect("/varlik");
}
