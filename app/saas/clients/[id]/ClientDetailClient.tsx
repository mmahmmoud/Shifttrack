"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

const STATUS_STYLES: Record<string,{bg:string,color:string}> = {
  active:    { bg:"#dcfce7", color:"#15803d" },
  grace:     { bg:"#fef9c3", color:"#a16207" },
  suspended: { bg:"#fee2e2", color:"#dc2626" },
  archived:  { bg:"#f3f4f6", color:"#6b7280" },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.archived;
  return <span style={{padding:"4px 12px",borderRadius:999,fontSize:12,fontWeight:700,background:s.bg,color:s.color,textTransform:"uppercase"}}>{status}</span>;
}

function TimeAgo({ date }: { date: string }) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return <>{mins}m ago</>;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return <>{hrs}h ago</>;
  return <>{Math.floor(hrs / 24)}d ago</>;
}

export default function ClientDetailClient({ clientId }: { clientId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [client, setClient] = useState<any>(null);
  const [tab, setTab] = useState("overview");
  const [msg, setMsg] = useState<{type:"ok"|"bad",text:string}|null>(null);
  const [loading, setLoading] = useState(true);

  // Sub-state
  const [features, setFeatures] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsPage, setLogsPage] = useState(1);
  const [logsFilter, setLogsFilter] = useState({ action:"", from:"", to:"" });
  const [expandedLog, setExpandedLog] = useState<number|null>(null);
  const [suspendModal, setSuspendModal] = useState(false);
  const [archiveModal, setArchiveModal] = useState(false);
  const [archiveConfirm, setArchiveConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/admin/v1/clients/${clientId}`);
    const d = await res.json();
    setLoading(false);
    if (!d.error) setClient(d.client);
  }

  async function loadFeatures() {
    const res = await fetch(`/api/admin/v1/clients/${clientId}/features`);
    const d = await res.json();
    if (!d.error) setFeatures(d.features || []);
  }

  async function loadLogs(p=1) {
    const params = new URLSearchParams({ page: String(p) });
    if (logsFilter.action) params.set("action", logsFilter.action);
    if (logsFilter.from) params.set("from", logsFilter.from);
    if (logsFilter.to) params.set("to", logsFilter.to);
    const res = await fetch(`/api/admin/v1/clients/${clientId}/logs?${params}`);
    const d = await res.json();
    if (!d.error) { setLogs(d.logs||[]); setLogsTotal(d.total||0); }
  }

  useEffect(() => { load(); }, [clientId]);
  useEffect(() => { if (tab==="features") loadFeatures(); }, [tab]);
  useEffect(() => { if (tab==="log") loadLogs(logsPage); }, [tab, logsPage, logsFilter]);

  // Show success toast if just created
  useEffect(() => {
    if (searchParams.get("created") === "1") {
      setMsg({ type:"ok", text:`Client created successfully.` });
      window.history.replaceState({}, "", `/saas/clients/${clientId}`);
    }
  }, []);

  async function saveFeatures() {
    setSaving(true);
    const enabledIds = features.filter(f=>f.enabled).map(f=>f.cfeatures_id);
    const res = await fetch(`/api/admin/v1/clients/${clientId}/features`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feature_ids: enabledIds }),
    });
    const d = await res.json();
    setSaving(false);
    if (res.ok) { setMsg({type:"ok",text:"Features updated."}); loadFeatures(); }
    else setMsg({ type:"bad", text: d.error || "Failed" });
  }

  async function changeStatus(status: string, reason?: string, notes?: string) {
    setSaving(true);
    const res = await fetch(`/api/admin/v1/clients/${clientId}/status`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, reason, notes }),
    });
    const d = await res.json();
    setSaving(false);
    if (res.ok) {
      setMsg({ type:"ok", text:`Client ${status} successfully.` });
      setSuspendModal(false); setArchiveModal(false);
      load();
    } else setMsg({ type:"bad", text: d.error || "Failed" });
  }

  if (loading) return <div style={{textAlign:"center",padding:60,color:"var(--muted)"}}>Loading…</div>;
  if (!client) return <div className="notice bad">Client not found.</div>;

  const daysLeft = client.clients_subscription_end_date
    ? Math.ceil((new Date(client.clients_subscription_end_date).getTime() - Date.now()) / 86400000)
    : null;

  const TABS = ["Overview","Subscription","Features","Users","Policy","Log"];

  return (
    <>
      <div className="page-header">
        <Link href="/saas/clients" className="btn ghost sm">← Clients</Link>
      </div>

      {msg && <div className={`notice ${msg.type}`} style={{marginBottom:16}}>{msg.text}<button className="btn sm ghost" style={{marginLeft:12}} onClick={()=>setMsg(null)}>✕</button></div>}

      {/* Profile Header Banner */}
      <div className="card" style={{marginBottom:16}}>
        <div style={{padding:"20px 24px"}}>
          <div style={{display:"flex",gap:16,alignItems:"flex-start",flexWrap:"wrap"}}>
            {client.clients_logo && <img src={client.clients_logo} alt="Logo" style={{width:56,height:56,borderRadius:10,objectFit:"cover",border:"1px solid var(--border)"}} />}
            <div style={{flex:1}}>
              <div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",marginBottom:4}}>
                <h1 style={{fontSize:20,fontWeight:800}}>{client.clients_company}</h1>
                <StatusBadge status={client.clients_status} />
                {daysLeft !== null && daysLeft <= 30 && daysLeft > 0 && (
                  <span style={{fontSize:12,background:"#fef9c3",color:"#a16207",padding:"2px 8px",borderRadius:6,fontWeight:600}}>{daysLeft}d remaining</span>
                )}
                {daysLeft !== null && daysLeft <= 0 && (
                  <span style={{fontSize:12,background:"#fee2e2",color:"#dc2626",padding:"2px 8px",borderRadius:6,fontWeight:600}}>Expired</span>
                )}
              </div>
              <div style={{fontSize:13,color:"var(--muted)",display:"flex",gap:12,flexWrap:"wrap"}}>
                <span>{client.clients_name}</span>
                <a href={`mailto:${client.clients_email}`} style={{color:"var(--accent)"}}>{client.clients_email}</a>
                <a href={`tel:${client.clients_mobile}`}>{client.clients_mobile}</a>
                <span>{client.city?.city_name}, {client.city?.country?.country_name}</span>
              </div>
              <div style={{fontSize:12,color:"var(--muted)",marginTop:4,display:"flex",gap:12,flexWrap:"wrap"}}>
                <span>Service: <strong>{client.servicetype?.servicetype_name}</strong></span>
                {client.clients_slogin && <span>Subdomain: <strong>{client.clients_slogin}.shifttrack.io</strong></span>}
                <span>Timezone: <strong>{client.clients_timezone}</strong></span>
                <span>Max Users: <strong>{client.clients_max_users}</strong></span>
                {client.clients_subscription_end_date && <span>Expires: <strong>{new Date(client.clients_subscription_end_date).toLocaleDateString()}</strong></span>}
              </div>
            </div>

            {/* Action buttons */}
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              <Link href={`/saas/clients/${clientId}/edit`} className="btn sm">✏ Edit</Link>
              <Link href={`/saas/clients/${clientId}/features`} className="btn sm">⚑ Features</Link>
              {client.clients_status === "active" && <button className="btn sm danger" onClick={()=>setSuspendModal(true)}>⏸ Suspend</button>}
              {client.clients_status === "grace" && <button className="btn sm danger" onClick={()=>setSuspendModal(true)}>⏸ Suspend</button>}
              {client.clients_status === "suspended" && (
                <>
                  <button className="btn sm" style={{color:"var(--ok)",borderColor:"var(--ok)"}} onClick={()=>changeStatus("active")}>▶ Reinstate</button>
                  <button className="btn sm danger" onClick={()=>setArchiveModal(true)}>☰ Archive</button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{borderTop:"1px solid var(--border)",display:"flex",padding:"0 16px",gap:2}}>
          {TABS.map(t=>(
            <button key={t} style={{padding:"10px 14px",border:"none",background:"none",cursor:"pointer",fontSize:13,fontWeight:tab===t.toLowerCase()?700:400,color:tab===t.toLowerCase()?"var(--accent)":"var(--muted)",borderBottom:tab===t.toLowerCase()?"2px solid var(--accent)":"2px solid transparent",transition:"all .15s"}} onClick={()=>setTab(t.toLowerCase())}>{t}</button>
          ))}
        </div>
      </div>

      {/* Overview Tab */}
      {tab==="overview" && (
        <div className="card card-body">
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:20}}>
            {[
              ["Company Name", client.clients_company],
              ["Contact Name", client.clients_name],
              ["Email", client.clients_email],
              ["Mobile", client.clients_mobile],
              ["Office Tel", client.clients_tel || "—"],
              ["Country / City", `${client.city?.country?.country_name} / ${client.city?.city_name}`],
              ["Address", client.clients_address],
              ["Timezone", `${client.clients_timezone} — now ${new Date().toLocaleTimeString("en-US",{timeZone:client.clients_timezone,hour:"2-digit",minute:"2-digit"})}`],
              ["Service Type", client.servicetype?.servicetype_name],
              ["Status", client.clients_status],
              ["Max Users", client.clients_max_users],
              ["Active Users", `${client._count?.user_accounts} / ${client.clients_max_users}`],
              ["Active Employees", client._count?.employees],
              ["Sites", client._count?.sites],
              ["Created", new Date(client.created_at).toLocaleString()],
              ["Last Updated", client.updated_at ? `${new Date(client.updated_at).toLocaleString()}` : "—"],
            ].map(([k,v]) => (
              <div key={k as string} style={{display:"flex",gap:10}}>
                <div style={{color:"var(--muted)",fontSize:12,minWidth:140,paddingTop:1}}>{k}</div>
                <div style={{fontWeight:600,fontSize:13}}>{String(v)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Subscription Tab */}
      {tab==="subscription" && (
        <div className="card card-body">
          <div style={{display:"grid",gap:14}}>
            {[
              ["Subscription End Date", client.clients_subscription_end_date ? new Date(client.clients_subscription_end_date).toLocaleDateString() : "—"],
              ["Days Remaining", daysLeft !== null ? (daysLeft > 0 ? `${daysLeft} days` : `Expired ${Math.abs(daysLeft)} days ago`) : "—"],
              ["Max Users", client.clients_max_users],
              ["Active User Accounts", client._count?.user_accounts],
              ["Data Delete After", client.clients_data_delete_after ? new Date(client.clients_data_delete_after).toLocaleDateString() : "Not set (retain indefinitely)"],
              ["Status", client.clients_status],
            ].map(([k,v]) => (
              <div key={k as string} style={{display:"flex",gap:16,padding:"10px 0",borderBottom:"1px solid var(--border)"}}>
                <div style={{color:"var(--muted)",fontSize:13,minWidth:200}}>{k}</div>
                <div style={{fontWeight:600,fontSize:13}}>{String(v)}</div>
              </div>
            ))}
          </div>
          <div style={{marginTop:16}}>
            <Link href={`/saas/clients/${clientId}/edit`} className="btn">✏ Edit Subscription Dates</Link>
          </div>
        </div>
      )}

      {/* Features Tab */}
      {tab==="features" && (
        <div className="card card-body">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <div style={{fontSize:13,color:"var(--muted)"}}>Toggle features on/off for this client. Click Save to apply.</div>
            <button className="btn primary" onClick={saveFeatures} disabled={saving}>{saving?"Saving…":"Save Changes"}</button>
          </div>
          <div style={{display:"grid",gap:10}}>
            {features.map(f=>(
              <div key={f.cfeatures_id} style={{display:"flex",gap:14,padding:"14px 16px",border:`1px solid ${f.enabled?"var(--accent)":"var(--border)"}`,borderRadius:10,cursor:"pointer",background:f.enabled?"var(--accent-weak)":"#fff",transition:"all .15s"}}
                onClick={()=>setFeatures(fs=>fs.map(x=>x.cfeatures_id===f.cfeatures_id?{...x,enabled:!x.enabled}:x))}>
                <div style={{width:22,height:22,borderRadius:6,border:`2px solid ${f.enabled?"var(--accent)":"var(--border)"}`,background:f.enabled?"var(--accent)":"#fff",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginTop:2}}>
                  {f.enabled && <span style={{color:"#fff",fontSize:14}}>✓</span>}
                </div>
                <div>
                  <div style={{fontWeight:600,color:f.enabled?"var(--accent)":"var(--ink)"}}>{f.cfeatures_name}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Activity Log Tab */}
      {tab==="log" && (
        <div className="card">
          <div style={{padding:"14px 16px",borderBottom:"1px solid var(--border)",display:"flex",gap:10,flexWrap:"wrap"}}>
            <select className="select" style={{width:160}} value={logsFilter.action} onChange={e=>{setLogsFilter(f=>({...f,action:e.target.value}));setLogsPage(1);}}>
              <option value="">All Actions</option>
              <option value="insert">Insert</option>
              <option value="update">Update</option>
              <option value="delete">Delete</option>
            </select>
            <input className="input" type="date" style={{width:155}} value={logsFilter.from} onChange={e=>{setLogsFilter(f=>({...f,from:e.target.value}));setLogsPage(1);}} placeholder="From date" />
            <input className="input" type="date" style={{width:155}} value={logsFilter.to} onChange={e=>{setLogsFilter(f=>({...f,to:e.target.value}));setLogsPage(1);}} placeholder="To date" />
            <span style={{fontSize:12,color:"var(--muted)",alignSelf:"center"}}>{logsTotal} entries</span>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Timestamp</th><th>Action</th><th>Table</th><th>Admin</th><th>Summary</th></tr></thead>
              <tbody>
                {logs.length===0 && <tr><td colSpan={5} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>No activity logged yet</td></tr>}
                {logs.map((l:any) => (
                  <>
                    <tr key={l.admin_log_id} style={{cursor:"pointer"}} onClick={()=>setExpandedLog(expandedLog===l.admin_log_id?null:l.admin_log_id)}>
                      <td style={{fontSize:12,whiteSpace:"nowrap"}}>{new Date(l.created_at).toLocaleString()}</td>
                      <td><span style={{fontWeight:700,color:l.action_log==="insert"?"var(--ok)":l.action_log==="delete"?"var(--bad)":"var(--warn)"}}>{l.action_log}</span></td>
                      <td style={{fontSize:12,fontFamily:"monospace",color:"var(--muted)"}}>{l.table_name_log}</td>
                      <td style={{fontSize:12}}>{l.topadmin?.topadmin_email || "—"}</td>
                      <td style={{fontSize:12,color:"var(--muted)"}}>
                        {l.new_values ? Object.entries(l.new_values as Record<string,any>).filter(([k])=>!["created_at","updated_at"].includes(k)).map(([k,v])=>`${k}: ${v}`).slice(0,2).join(" · ") : "—"}
                      </td>
                    </tr>
                    {expandedLog===l.admin_log_id && (
                      <tr key={`${l.admin_log_id}-exp`}>
                        <td colSpan={5} style={{background:"#f8fafc",padding:"12px 16px"}}>
                          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
                            <div>
                              <div style={{fontSize:11,fontWeight:700,color:"var(--bad)",marginBottom:6,textTransform:"uppercase"}}>Old Values</div>
                              <pre style={{fontSize:12,background:"#fee2e2",padding:10,borderRadius:6,overflow:"auto"}}>{JSON.stringify(l.old_values,null,2)}</pre>
                            </div>
                            <div>
                              <div style={{fontSize:11,fontWeight:700,color:"var(--ok)",marginBottom:6,textTransform:"uppercase"}}>New Values</div>
                              <pre style={{fontSize:12,background:"#dcfce7",padding:10,borderRadius:6,overflow:"auto"}}>{JSON.stringify(l.new_values,null,2)}</pre>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Suspend Modal */}
      {suspendModal && (
        <SuspendModal client={client} onConfirm={(r,n)=>changeStatus("suspended",r,n)} onClose={()=>setSuspendModal(false)} />
      )}

      {/* Archive Modal */}
      {archiveModal && (
        <div className="modal-backdrop" onClick={e=>e.target===e.currentTarget&&setArchiveModal(false)}>
          <div className="modal">
            <div className="modal-header"><span className="modal-title">⛔ Archive Client Account</span><button className="btn ghost sm" onClick={()=>setArchiveModal(false)}>✕</button></div>
            <div className="modal-body">
              <div style={{background:"#fff8f8",border:"1px solid #fca5a5",borderRadius:8,padding:"12px 14px",marginBottom:16,fontSize:13}}>
                <strong>This action cannot be undone from the UI.</strong><br/>
                The account will be permanently closed and data retained per the data retention policy.
              </div>
              <div className="form-group">
                <label className="label">Type the company name to confirm: <strong>{client.clients_company}</strong></label>
                <input className="input" placeholder="Type company name exactly…" value={archiveConfirm} onChange={e=>setArchiveConfirm(e.target.value)} />
                {archiveConfirm && archiveConfirm !== client.clients_company && (
                  <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>Company name does not match. Archive cancelled.</div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn" onClick={()=>setArchiveModal(false)}>Cancel</button>
              <button className="btn danger" disabled={archiveConfirm!==client.clients_company||saving} onClick={()=>changeStatus("archived")}>
                {saving?"Archiving…":"Confirm Archive"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function SuspendModal({ client, onConfirm, onClose }: { client:any, onConfirm:(r:string,n:string)=>void, onClose:()=>void }) {
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  return (
    <div className="modal-backdrop" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal">
        <div className="modal-header"><span className="modal-title">⚠ Suspend Client Account</span><button className="btn ghost sm" onClick={onClose}>✕</button></div>
        <div className="modal-body">
          <div style={{background:"#fff8f8",border:"1px solid #fca5a5",borderRadius:8,padding:"12px 14px",marginBottom:16,fontSize:13}}>
            You are about to suspend <strong>{client.clients_company}</strong>.<br/>
            All users will be logged out immediately and will not be able to log in until the account is reinstated.
          </div>
          <div className="form-group">
            <label className="label">Reason for Suspension *</label>
            <select className="select" required value={reason} onChange={e=>setReason(e.target.value)}>
              <option value="">Select reason…</option>
              <option>Non-payment</option><option>Policy violation</option>
              <option>Client request</option><option>Other</option>
            </select>
          </div>
          <div className="form-group">
            <label className="label">Internal Notes (optional)</label>
            <textarea className="textarea" placeholder="Notes visible only to super-admins…" value={notes} onChange={e=>setNotes(e.target.value)} rows={3} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn danger" disabled={!reason||saving} onClick={async()=>{setSaving(true);await onConfirm(reason,notes);setSaving(false);}}>
            {saving?"Suspending…":"Confirm Suspension"}
          </button>
        </div>
      </div>
    </div>
  );
}
