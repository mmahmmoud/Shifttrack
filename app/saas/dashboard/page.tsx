import AppShell from "@/components/layout/AppShell";
import SaasDashboardClient from "./SaasDashboardClient";
export default function Page() {
  return (
    <AppShell allowedRoles={["TOPADMIN"]} title="SaaS Dashboard">
      <SaasDashboardClient />
    </AppShell>
  );
}
