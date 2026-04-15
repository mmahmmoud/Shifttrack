import AppShell from "@/components/layout/AppShell";
import EditClientClient from "./EditClientClient";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell allowedRoles={["TOPADMIN"]} title="Edit Client"><EditClientClient clientId={id} /></AppShell>;
}
