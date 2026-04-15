import AppShell from "@/components/layout/AppShell";
import EmployeeScheduleClient from "./EmployeeScheduleClient";
export default function Page() {
  return <AppShell allowedRoles={["EMPLOYEE"]} title="My Schedule"><EmployeeScheduleClient /></AppShell>;
}
