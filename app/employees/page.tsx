import AppShell from "@/components/layout/AppShell";
import EmployeesClient from "./EmployeesClient";
export default function Page() {
  return <AppShell allowedRoles={["CLIENT_ADMIN","CLIENT_STAFF"]} title="Employees"><EmployeesClient /></AppShell>;
}
