import AppShell from "@/components/layout/AppShell";
import EmployeePortalClient from "./EmployeePortalClient";
export default function Page() {
  return <AppShell allowedRoles={["EMPLOYEE"]} title="My Shifts"><EmployeePortalClient /></AppShell>;
}
