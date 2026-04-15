import AppShell from "@/components/layout/AppShell";
import AttendanceClient from "./AttendanceClient";
export default function Page() {
  return <AppShell allowedRoles={["CLIENT_ADMIN","CLIENT_STAFF"]} title="Attendance"><AttendanceClient /></AppShell>;
}
