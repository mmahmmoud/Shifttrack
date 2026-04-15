import AppShell from "@/components/layout/AppShell";
import ScheduleClient from "./ScheduleClient";
export default function Page() {
  return <AppShell allowedRoles={["CLIENT_ADMIN","CLIENT_STAFF"]} title="Schedule"><ScheduleClient /></AppShell>;
}
