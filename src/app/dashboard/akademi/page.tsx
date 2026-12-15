import { permanentRedirect } from "next/navigation";

export default function LegacyDashboardAkademiRedirect() {
  permanentRedirect("/akademi");
}
