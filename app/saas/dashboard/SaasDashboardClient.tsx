"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Stats = {
  totalClients: number; activeClients: number;
  totalEmployees: number; totalSites: number;
  recentClients: any[];
};

const STATUS_BADGE: Record<string,string> = {
  active: "ok", suspended: "bad", grace: "warn", archived: "muted",
};

export default function SaasDashboardClient() {
  const [data, setData] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/saas/dashboard").then(r => r.json()).then(d => {
      if (d.error) setError(d.error);
      else setData(d);
    }).catch(() => setError("Failed to load"));
  }, []);

  if (error) return <div className="notice bad">{error}</div>;
  if (!data) return <div className="muted" style={{padding:40,textAlign:"center"}}>Loading…</div>;

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">SaaS Dashboard</h1>
        <div className="page-actions">
          <Link href="/saas/clients" className="btn primary">Manage Clients</Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Clients</div>
          <div className="stat-value">{data.totalClients}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Clients</div>
          <div className="stat-value" style={{color:"var(--ok)"}}>{data.activeClients}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Employees</div>
          <div className="stat-value">{data.totalEmployees}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Sites</div>
          <div className="stat-value">{data.totalSites}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">Recent Clients</span></div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Client</th><th>Company</th><th>Status</th>
                <th>Employees</th><th>Sites</th><th>Subscription</th><th></th>
              </tr>
            </thead>
            <tbody>
              {data.recentClients.map((c: any) => (
                <tr key={c.clients_id}>
                  <td><strong>{c.clients_name}</strong></td>
                  <td>{c.clients_company}</td>
                  <td><span className={`badge ${STATUS_BADGE[c.clients_status] || "muted"}`}>{c.clients_status}</span></td>
                  <td>{c._count.employees}</td>
                  <td>{c._count.sites}</td>
                  <td style={{color:"var(--muted)",fontSize:12}}>{c.clients_subscription_end_date ? new Date(c.clients_subscription_end_date).toLocaleDateString() : "—"}</td>
                  <td><Link href={`/saas/clients/${c.clients_id}`} className="btn sm">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
