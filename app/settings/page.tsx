import AppShell from "@/components/layout/AppShell";
import SettingsClient from "./SettingsClient";
export default function Page() {
  return <AppShell allowedRoles={["CLIENT_ADMIN"]} title="Settings"><SettingsClient /></AppShell>;
}
