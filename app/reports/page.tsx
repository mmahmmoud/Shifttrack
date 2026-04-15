import AppShell from "@/components/layout/AppShell";
import ReportsClient from "./ReportsClient";
export default function Page() {
  return <AppShell allowedRoles={["CLIENT_ADMIN","CLIENT_STAFF"]} title="Reports"><ReportsClient /></AppShell>;
}
