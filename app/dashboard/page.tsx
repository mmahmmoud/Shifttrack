import AppShell from "@/components/layout/AppShell";
import DashboardClient from "./DashboardClient";
export default function Page() {
  return <AppShell allowedRoles={["CLIENT_ADMIN","CLIENT_STAFF"]} title="Dashboard"><DashboardClient /></AppShell>;
}
