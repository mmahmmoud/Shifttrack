import AppShell from "@/components/layout/AppShell";
import ClientsListClient from "./ClientsListClient";
import { Suspense } from "react";
export default function Page() {
  return (
    <AppShell allowedRoles={["TOPADMIN"]} title="Client Management">
      <Suspense fallback={<div style={{textAlign:"center",padding:60,color:"var(--muted)"}}>Loading…</div>}>
        <ClientsListClient />
      </Suspense>
    </AppShell>
  );
}
