"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";

const STATUS_STYLES: Record<string,{bg:string,color:string,border:string}> = {
  active:    { bg:"#dcfce7", color:"#15803d", border:"#86efac" },
  grace:     { bg:"#fef9c3", color:"#a16207", border:"#fde047" },
  suspended: { bg:"#fee2e2", color:"#dc2626", border:"#fca5a5" },
  archived:  { bg:"#f3f4f6", color:"#6b7280", border:"#d1d5db" },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.archived;
  return (
    <span style={{ display:"inline-flex",alignItems:"center",padding:"3px 10px",borderRadius:999,fontSize:11,fontWeight:700,background:s.bg,color:s.color,border:`1px solid ${s.border}`,textTransform:"uppercase",letterSpacing:".04em" }}>
      {status}
    </span>
  );
}

function DaysRemaining({ date }: { date: string | null }) {
  if (!date) return <span style={{color:"var(--muted)"}}>—</span>;
  const days = Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
  if (days < 0) return <span style={{color:"var(--bad)",fontSize:12}}>Expired {Math.abs(days)}d ago</span>;
  if (days <= 30) return <span style={{color:"var(--warn)",fontSize:12}}>{days}d left</span>;
  return <span style={{fontSize:12,color:"var(--muted)"}}>{new Date(date).toLocaleDateString()}</span>;
}

export default function ClientsListClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [clients, setClients] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [servicetypes, setServicetypes] = useState<any[]>([]);
  const [countries, setCountries] = useState<any[]>([]);
  const [allCities, setAllCities] = useState<any[]>([]);
  const [msg, setMsg] = useState<{type:"ok"|"bad",text:string}|null>(null);

  // Filters from URL
  const q = searchParams.get("q") || "";
  const status = searchParams.get("status") || "";
  const servicetype_id = searchParams.get("servicetype_id") || "";
  const city_id = searchParams.get("city_id") || "";
  const page = Number(searchParams.get("page") || 1);
  const sort = searchParams.get("sort") || "created_at";
  const order = searchParams.get("order") || "desc";

  function updateParams(updates: Record<string,string>) {
    const p = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k,v]) => v ? p.set(k,v) : p.delete(k));
    if (updates.q !== undefined || updates.status !== undefined || updates.servicetype_id !== undefined || updates.city_id !== undefined) {
      p.set("page","1");
    }
    router.push(`${pathname}?${p.toString()}`);
  }

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (status) p.set("status", status);
    if (servicetype_id) p.set("servicetype_id", servicetype_id);
    if (city_id) p.set("city_id", city_id);
    p.set("page", String(page));
    p.set("sort", sort);
    p.set("order", order);
    const res = await fetch(`/api/admin/v1/clients?${p}`);
    const d = await res.json();
    setLoading(false);
    if (!d.error) { setClients(d.clients||[]); setTotal(d.total||0); setPages(d.pages||1); }
  }, [q, status, servicetype_id, city_id, page, sort, order]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/v1/servicetypes").then(r=>r.json()),
      fetch("/api/admin/v1/countries").then(r=>r.json()),
    ]).then(([st, co]) => {
      setServicetypes(st.types || []);
      setCountries(co.countries || []);
      setAllCities((co.countries || []).flatMap((c:any) => c.cities));
    });
  }, []);

  // Sort handler
  function handleSort(col: string) {
    const newOrder = sort === col && order === "asc" ? "desc" : "asc";
    updateParams({ sort: col, order: newOrder });
  }
  function SortIcon({ col }: { col: string }) {
    if (sort !== col) return <span style={{color:"#ccc",marginLeft:4}}>↕</span>;
    return <span style={{color:"var(--accent)",marginLeft:4}}>{order==="asc"?"↑":"↓"}</span>;
  }

  // Quick suspend from list
  const [suspendModal, setSuspendModal] = useState<any>(null);

  async function doSuspend(reason: string, notes: string) {
    const res = await fetch(`/api/admin/v1/clients/${suspendModal.clients_id}/status`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "suspended", reason, notes }),
    });
    const d = await res.json();
    if (res.ok) { setMsg({type:"ok",text:"Client suspended."}); setSuspendModal(null); load(); }
    else setMsg({ type:"bad", text: d.error || "Failed" });
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Client Management</h1>
        <div style={{color:"var(--muted)",fontSize:13,marginLeft:8}}>
          {total} client{total!==1?"s":""}
        </div>
        <div className="page-actions">
          <Link href="/saas/clients/new" className="btn primary">+ Add Client</Link>
        </div>
      </div>

      {msg && <div className={`notice ${msg.type}`} style={{marginBottom:16}}>{msg.text}<button className="btn sm ghost" style={{marginLeft:12}} onClick={()=>setMsg(null)}>✕</button></div>}

      {/* Filter toolbar */}
      <div className="card card-body" style={{marginBottom:16,padding:"14px 16px"}}>
        <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"}}>
          <div style={{position:"relative",flex:"1 1 240px",minWidth:200}}>
            <span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:"var(--muted)",fontSize:14}}>🔍</span>
            <input
              className="input" style={{paddingLeft:32}}
              placeholder="Search by name, email, company…"
              value={q}
              onChange={e => updateParams({ q: e.target.value })}
            />
          </div>
          <select className="select" style={{width:160}} value={status} onChange={e=>updateParams({status:e.target.value})}>
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="grace">Grace Period</option>
            <option value="suspended">Suspended</option>
            <option value="archived">Archived</option>
          </select>
          <select className="select" style={{width:170}} value={servicetype_id} onChange={e=>updateParams({servicetype_id:e.target.value})}>
            <option value="">All Services</option>
            {servicetypes.map((s:any) => <option key={s.servicetype_id} value={s.servicetype_id}>{s.servicetype_name}</option>)}
          </select>
          <select className="select" style={{width:160}} value={city_id} onChange={e=>updateParams({city_id:e.target.value})}>
            <option value="">All Cities</option>
            {allCities.map((c:any) => <option key={c.city_id} value={c.city_id}>{c.city_name}</option>)}
          </select>
          {(q||status||servicetype_id||city_id) && (
            <button className="btn ghost sm" onClick={()=>router.push(pathname)}>Clear filters</button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th style={{cursor:"pointer"}} onClick={()=>handleSort("clients_company")}>Company <SortIcon col="clients_company"/></th>
                <th>Contact</th>
                <th>Service Type</th>
                <th style={{cursor:"pointer"}} onClick={()=>handleSort("clients_status")}>Status <SortIcon col="clients_status"/></th>
                <th style={{cursor:"pointer"}} onClick={()=>handleSort("clients_subscription_end_date")}>Expires <SortIcon col="clients_subscription_end_date"/></th>
                <th style={{cursor:"pointer"}} onClick={()=>handleSort("clients_max_users")}>Max Users <SortIcon col="clients_max_users"/></th>
                <th>Users</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={8} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>Loading…</td></tr>}
              {!loading && clients.length===0 && (
                <tr><td colSpan={8} style={{textAlign:"center",padding:48,color:"var(--muted)"}}>
                  <div style={{fontSize:32,marginBottom:8}}>🏢</div>
                  No clients found. <Link href="/saas/clients/new" style={{color:"var(--accent)"}}>Add the first one.</Link>
                </td></tr>
              )}
              {clients.map((c:any, i:number) => (
                <tr key={c.clients_id}>
                  <td>
                    <div style={{fontWeight:700}}>{c.clients_company}</div>
                    {c.clients_slogin && <div style={{fontSize:11,color:"var(--muted)",fontFamily:"monospace"}}>{c.clients_slogin}.shifttrack.io</div>}
                  </td>
                  <td>
                    <div>{c.clients_name}</div>
                    <a href={`mailto:${c.clients_email}`} style={{fontSize:12,color:"var(--accent)"}}>{c.clients_email}</a>
                  </td>
                  <td style={{fontSize:12}}>{c.servicetype?.servicetype_name || "—"}</td>
                  <td><StatusBadge status={c.clients_status} /></td>
                  <td><DaysRemaining date={c.clients_subscription_end_date} /></td>
                  <td style={{textAlign:"center"}}>{c.clients_max_users}</td>
                  <td style={{textAlign:"center",fontSize:13}}>
                    <span style={{fontWeight:600}}>{c._count.user_accounts}</span>
                    <span style={{color:"var(--muted)"}}>/{c.clients_max_users}</span>
                  </td>
                  <td>
                    <div style={{display:"flex",gap:6}}>
                      <Link href={`/saas/clients/${c.clients_id}`} className="btn sm primary">View</Link>
                      <Link href={`/saas/clients/${c.clients_id}/edit`} className="btn sm">Edit</Link>
                      {c.clients_status === "active" && (
                        <button className="btn sm danger" onClick={() => setSuspendModal(c)}>Suspend</button>
                      )}
                      {c.clients_status === "suspended" && (
                        <button className="btn sm" style={{color:"var(--ok)",borderColor:"var(--ok)"}} onClick={async () => {
                          await fetch(`/api/admin/v1/clients/${c.clients_id}/status`, {
                            method:"PATCH",headers:{"Content-Type":"application/json"},
                            body:JSON.stringify({status:"active"}),
                          });
                          load();
                        }}>Reinstate</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div style={{display:"flex",gap:6,padding:"12px 16px",borderTop:"1px solid var(--border)",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:12,color:"var(--muted)"}}>Showing {((page-1)*25)+1}–{Math.min(page*25,total)} of {total} clients</span>
            <div style={{display:"flex",gap:4}}>
              <button className="btn sm" disabled={page<=1} onClick={()=>updateParams({page:String(page-1)})}>← Prev</button>
              {Array.from({length:Math.min(pages,7)},(_,i)=>i+1).map(p=>(
                <button key={p} className={`btn sm ${p===page?"primary":""}`} onClick={()=>updateParams({page:String(p)})}>{p}</button>
              ))}
              <button className="btn sm" disabled={page>=pages} onClick={()=>updateParams({page:String(page+1)})}>Next →</button>
            </div>
          </div>
        )}
      </div>

      {/* Suspend Modal */}
      {suspendModal && <SuspendModal client={suspendModal} onConfirm={doSuspend} onClose={()=>setSuspendModal(null)} />}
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
        <div className="modal-header">
          <span className="modal-title">⚠ Suspend Client Account</span>
          <button className="btn ghost sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div style={{background:"#fff8f8",border:"1px solid #fca5a5",borderRadius:8,padding:"12px 14px",marginBottom:16,fontSize:13}}>
            You are about to suspend <strong>{client.clients_company}</strong>.<br/>
            All users will be logged out immediately and will not be able to log in until the account is reinstated.
          </div>
          <div className="form-group">
            <label className="label">Reason for Suspension *</label>
            <select className="select" required value={reason} onChange={e=>setReason(e.target.value)}>
              <option value="">Select reason…</option>
              <option>Non-payment</option>
              <option>Policy violation</option>
              <option>Client request</option>
              <option>Other</option>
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
