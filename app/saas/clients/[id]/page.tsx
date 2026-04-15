import AppShell from "@/components/layout/AppShell";
import ClientDetailClient from "./ClientDetailClient";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell allowedRoles={["TOPADMIN"]} title="Client Detail"><ClientDetailClient clientId={id} /></AppShell>;
}
