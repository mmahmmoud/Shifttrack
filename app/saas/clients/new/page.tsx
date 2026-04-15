import AppShell from "@/components/layout/AppShell";
import AddClientWizard from "./AddClientWizard";
export default function Page() {
  return <AppShell allowedRoles={["TOPADMIN"]} title="Add New Client"><AddClientWizard /></AppShell>;
}
