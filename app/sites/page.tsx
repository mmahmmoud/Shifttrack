import AppShell from "@/components/layout/AppShell";
import SitesClient from "./SitesClient";
export default function Page() {
  return <AppShell allowedRoles={["CLIENT_ADMIN","CLIENT_STAFF"]} title="Sites"><SitesClient /></AppShell>;
}
