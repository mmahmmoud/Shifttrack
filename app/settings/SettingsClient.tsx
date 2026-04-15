"use client";
import { useEffect, useState } from "react";

export default function SettingsClient() {
  const [tab, setTab] = useState<"policies"|"roles"|"accounts"|"audit">("policies");
  const [policies, setPolicies] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [msg, setMsg] = useState<{type:"ok"|"bad",text:string}|null>(null);
  const [creds, setCreds] = useState<{username:string,password:string}|null>(null);

  // Audit log state
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditPage, setAuditPage] = useState(1);
  const [auditFilter, setAuditFilter] = useState({ action: "", table: "", from: "", to: "" });
  const [auditLoading, setAuditLoading] = useState(false);

  // Policy form
  const [showPolicy, setShowPolicy] = useState(false);
  const [policyForm, setPolicyForm] = useState({
    policy_name:"", effective_from:"", effective_to:"",
    late_grace_minutes:0, early_leave_grace_minutes:0,
    overtime_allowed:true, overtime_minimum_minutes:0,
    break_paid:true, break_minutes:0,
    missing_checkin_action:"absent", missing_checkout_action:"auto_checkout",
  });

  // Account form
  const [showAccount, setShowAccount] = useState(false);
  const [accountForm, setAccountForm] = useState({ useraccount_name:"", useraccount_email:"", useraccount_un:"", role_id:"" });
  const [saving, setSaving] = useState(false);

  async function load() {
    const [p,r,a] = await Promise.all([
      fetch("/api/client/policies").then(x=>x.json()),
      fetch("/api/client/roles").then(x=>x.json()),
      fetch("/api/client/accounts").then(x=>x.json()),
    ]);
    setPolicies(p.policies||[]);
    setRoles(r.roles||[]);
    setAccounts(a.accounts||[]);
  }
  useEffect(()=>{ load(); },[]);

  async function loadAudit(page=1) {
    setAuditLoading(true);
    const p = new URLSearchParams({ page: String(page) });
    if (auditFilter.action) p.set("action", auditFilter.action);
    if (auditFilter.table) p.set("table", auditFilter.table);
    if (auditFilter.from) p.set("from", auditFilter.from);
    if (auditFilter.to) p.set("to", auditFilter.to);
    const res = await fetch(`/api/client/audit?${p}`);
    const d = await res.json();
    setAuditLoading(false);
    if (!d.error) { setAuditLogs(d.logs||[]); setAuditTotal(d.total||0); }
  }
  useEffect(()=>{ if (tab==="audit") loadAudit(auditPage); }, [tab, auditPage, auditFilter]);

  async function savePolicy(e:React.FormEvent) {
    e.preventDefault(); setSaving(true); setMsg(null);
    const res = await fetch("/api/client/policies",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        ...policyForm,
        late_grace_minutes:Number(policyForm.late_grace_minutes),
        early_leave_grace_minutes:Number(policyForm.early_leave_grace_minutes),
        overtime_minimum_minutes:Number(policyForm.overtime_minimum_minutes),
        break_minutes:Number(policyForm.break_minutes),
        effective_to:policyForm.effective_to||undefined,
      }),
    });
    const d=await res.json(); setSaving(false);
    if(!res.ok){setMsg({type:"bad",text:d.error||"Failed"});return;}
    setMsg({type:"ok",text:"Policy saved."}); setShowPolicy(false); load();
  }

  async function createRole() {
    const name = window.prompt("Role name:");
    if(!name) return;
    const res = await fetch("/api/client/roles",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({role_name:name})});
    const d=await res.json();
    if(res.ok){setMsg({type:"ok",text:"Role created."});load();}
    else setMsg({type:"bad",text:d.error||"Failed"});
  }

  async function saveAccount(e:React.FormEvent) {
    e.preventDefault(); setSaving(true); setMsg(null);
    const res = await fetch("/api/client/accounts",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({...accountForm,role_id:Number(accountForm.role_id)}),
    });
    const d=await res.json(); setSaving(false);
    if(!res.ok){setMsg({type:"bad",text:d.error||"Failed"});return;}
    setMsg({type:"ok",text:"Account created."}); setCreds(d.credentials); setShowAccount(false); load();
  }

  const pf = (k:string,v:any) => setPolicyForm(p=>({...p,[k]:v}));

  const ACTION_COLORS: Record<string,string> = { insert:"var(--ok)", update:"var(--accent)", delete:"var(--bad)" };

  return (
    <>
      <div className="page-header"><h1 className="page-title">Settings</h1></div>

      {msg && <div className={`notice ${msg.type}`} style={{marginBottom:16}}>{msg.text}</div>}
      {creds && (
        <div className="notice info" style={{marginBottom:16}}>
          🔑 New Account — Username: <strong>{creds.username}</strong> &nbsp; Password: <strong>{creds.password}</strong>
          <button className="btn sm ghost" style={{marginLeft:12}} onClick={()=>setCreds(null)}>Dismiss</button>
        </div>
      )}

      {/* Tabs */}
      <div style={{display:"flex",gap:4,marginBottom:20,borderBottom:"1px solid var(--border)"}}>
        {(["policies","roles","accounts","audit"] as const).map(t=>(
          <button key={t} className="btn ghost"
            style={{borderRadius:"8px 8px 0 0",borderBottom:tab===t?"2px solid var(--accent)":"none",color:tab===t?"var(--accent)":"var(--muted)"}}
            onClick={()=>setTab(t)}>
            {t.charAt(0).toUpperCase()+t.slice(1)}
          </button>
        ))}
      </div>

      {tab==="policies" && (
        <>
          <div style={{marginBottom:16}}><button className="btn primary" onClick={()=>setShowPolicy(true)}>+ New Policy</button></div>
          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Name</th><th>Effective From</th><th>Effective To</th><th>Late Grace</th><th>Early Leave</th><th>Overtime</th><th>Break</th><th>Missing Actions</th></tr></thead>
                <tbody>
                  {policies.length===0 && <tr><td colSpan={8} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>No policies yet</td></tr>}
                  {policies.map((p:any)=>(
                    <tr key={p.policy_id}>
                      <td><strong>{p.policy_name||"Default"}</strong></td>
                      <td style={{fontSize:12}}>{new Date(p.effective_from).toLocaleDateString()}</td>
                      <td style={{fontSize:12,color:"var(--muted)"}}>{p.effective_to ? new Date(p.effective_to).toLocaleDateString() : "Ongoing"}</td>
                      <td>{p.late_grace_minutes}m</td>
                      <td>{p.early_leave_grace_minutes}m</td>
                      <td><span className={`badge ${p.overtime_allowed?"ok":"muted"}`}>{p.overtime_allowed?"Allowed":"No"}</span></td>
                      <td>{p.break_minutes}m {p.break_paid?"(paid)":"(unpaid)"}</td>
                      <td style={{fontSize:11,color:"var(--muted)"}}>In: {p.missing_checkin_action} / Out: {p.missing_checkout_action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab==="roles" && (
        <>
          <div style={{marginBottom:16}}><button className="btn primary" onClick={createRole}>+ New Role</button></div>
          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Role Name</th><th>Accounts</th><th>Permissions</th></tr></thead>
                <tbody>
                  {roles.length===0 && <tr><td colSpan={3} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>No roles yet</td></tr>}
                  {roles.map((r:any)=>(
                    <tr key={r.role_id}>
                      <td><strong>{r.role_name}</strong></td>
                      <td>{r._count.user_accounts}</td>
                      <td style={{fontSize:12,color:"var(--muted)"}}>{r.permissions.length>0 ? r.permissions.map((p:any)=>p.permission.permission_key).join(", ") : "No permissions assigned"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab==="accounts" && (
        <>
          <div style={{marginBottom:16}}><button className="btn primary" onClick={()=>setShowAccount(true)}>+ New Account</button></div>
          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Name</th><th>Username</th><th>Email</th><th>Role</th><th>Created</th></tr></thead>
                <tbody>
                  {accounts.length===0 && <tr><td colSpan={5} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>No accounts yet</td></tr>}
                  {accounts.map((a:any)=>(
                    <tr key={a.useraccount_id}>
                      <td><strong>{a.useraccount_name}</strong></td>
                      <td style={{fontFamily:"monospace",fontSize:12}}>{a.useraccount_un}</td>
                      <td style={{fontSize:12,color:"var(--muted)"}}>{a.useraccount_email}</td>
                      <td><span className="badge muted">{a.role.role_name}</span></td>
                      <td style={{fontSize:12,color:"var(--muted)"}}>{new Date(a.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab==="audit" && (
        <>
          {/* Filters */}
          <div style={{display:"flex",gap:8,marginBottom:16,flexWrap:"wrap",alignItems:"center"}}>
            <select className="select" style={{width:140}} value={auditFilter.action}
              onChange={e=>{setAuditFilter(f=>({...f,action:e.target.value}));setAuditPage(1);}}>
              <option value="">All actions</option>
              <option value="insert">Insert</option>
              <option value="update">Update</option>
              <option value="delete">Delete</option>
            </select>
            <select className="select" style={{width:160}} value={auditFilter.table}
              onChange={e=>{setAuditFilter(f=>({...f,table:e.target.value}));setAuditPage(1);}}>
              <option value="">All tables</option>
              <option value="employee">Employee</option>
              <option value="attendance">Attendance</option>
              <option value="sites">Sites</option>
              <option value="shift_assignments">Assignments</option>
            </select>
            <input className="input" type="date" style={{width:155}} value={auditFilter.from}
              onChange={e=>{setAuditFilter(f=>({...f,from:e.target.value}));setAuditPage(1);}} />
            <input className="input" type="date" style={{width:155}} value={auditFilter.to}
              onChange={e=>{setAuditFilter(f=>({...f,to:e.target.value}));setAuditPage(1);}} />
            <span style={{fontSize:12,color:"var(--muted)",alignSelf:"center"}}>{auditTotal} entries</span>
          </div>
          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Table</th><th>Record</th><th>Changes</th></tr></thead>
                <tbody>
                  {auditLoading && <tr><td colSpan={6} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>Loading…</td></tr>}
                  {!auditLoading && auditLogs.length===0 && <tr><td colSpan={6} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>No activity logged yet</td></tr>}
                  {!auditLoading && auditLogs.map((l:any)=>(
                    <tr key={String(l.log_id)}>
                      <td style={{fontSize:12,whiteSpace:"nowrap"}}>{new Date(l.created_at).toLocaleString()}</td>
                      <td style={{fontSize:12}}>{l.useraccount?.useraccount_name || "—"}<br/><span style={{color:"var(--muted)",fontSize:11}}>{l.useraccount?.useraccount_un}</span></td>
                      <td><span className="badge" style={{background:`color-mix(in srgb, ${ACTION_COLORS[l.action_log]||"var(--muted)"} 12%, white)`,color:ACTION_COLORS[l.action_log]||"var(--muted)",border:`1px solid color-mix(in srgb, ${ACTION_COLORS[l.action_log]||"var(--muted)"} 20%, white)`}}>{l.action_log}</span></td>
                      <td style={{fontSize:12,fontFamily:"monospace"}}>{l.table_name_log}</td>
                      <td style={{fontSize:12,fontFamily:"monospace"}}>#{l.record_id}</td>
                      <td style={{fontSize:11,color:"var(--muted)",maxWidth:260,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                        {l.new_values ? JSON.stringify(l.new_values) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {auditTotal > 50 && (
              <div style={{padding:"12px 20px",borderTop:"1px solid var(--border)",display:"flex",gap:8,alignItems:"center",justifyContent:"flex-end"}}>
                <button className="btn sm" disabled={auditPage===1} onClick={()=>setAuditPage(p=>p-1)}>← Prev</button>
                <span style={{fontSize:12,color:"var(--muted)"}}>Page {auditPage} of {Math.ceil(auditTotal/50)}</span>
                <button className="btn sm" disabled={auditPage*50>=auditTotal} onClick={()=>setAuditPage(p=>p+1)}>Next →</button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Policy Modal */}
      {showPolicy && (
        <div className="modal-backdrop" onClick={ev=>ev.target===ev.currentTarget&&setShowPolicy(false)}>
          <div className="modal" style={{maxWidth:560}}>
            <div className="modal-header"><span className="modal-title">New Attendance Policy</span><button className="btn ghost sm" onClick={()=>setShowPolicy(false)}>✕</button></div>
            <form onSubmit={savePolicy}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group"><label className="label">Policy Name</label><input className="input" value={policyForm.policy_name} onChange={e=>pf("policy_name",e.target.value)} placeholder="e.g. Standard 2024" /></div>
                  <div className="form-group"><label className="label">Effective From *</label><input className="input" type="date" required value={policyForm.effective_from} onChange={e=>pf("effective_from",e.target.value)} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="label">Late Grace (min)</label><input className="input" type="number" min={0} value={policyForm.late_grace_minutes} onChange={e=>pf("late_grace_minutes",e.target.value)} /></div>
                  <div className="form-group"><label className="label">Early Leave Grace (min)</label><input className="input" type="number" min={0} value={policyForm.early_leave_grace_minutes} onChange={e=>pf("early_leave_grace_minutes",e.target.value)} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="label">Overtime</label><select className="select" value={policyForm.overtime_allowed?"yes":"no"} onChange={e=>pf("overtime_allowed",e.target.value==="yes")}><option value="yes">Allowed</option><option value="no">Not Allowed</option></select></div>
                  <div className="form-group"><label className="label">Min OT (min)</label><input className="input" type="number" min={0} value={policyForm.overtime_minimum_minutes} onChange={e=>pf("overtime_minimum_minutes",e.target.value)} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="label">Break Paid</label><select className="select" value={policyForm.break_paid?"yes":"no"} onChange={e=>pf("break_paid",e.target.value==="yes")}><option value="yes">Yes</option><option value="no">No</option></select></div>
                  <div className="form-group"><label className="label">Break (min)</label><input className="input" type="number" min={0} value={policyForm.break_minutes} onChange={e=>pf("break_minutes",e.target.value)} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="label">Missing Check-In</label><select className="select" value={policyForm.missing_checkin_action} onChange={e=>pf("missing_checkin_action",e.target.value)}><option value="absent">Mark Absent</option><option value="auto_checkin">Auto Check-In</option><option value="ignore">Ignore</option></select></div>
                  <div className="form-group"><label className="label">Missing Check-Out</label><select className="select" value={policyForm.missing_checkout_action} onChange={e=>pf("missing_checkout_action",e.target.value)}><option value="auto_checkout">Auto Check-Out</option><option value="ignore">Ignore</option><option value="penalty">Penalty</option></select></div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={()=>setShowPolicy(false)}>Cancel</button>
                <button type="submit" className="btn primary" disabled={saving}>{saving?"Saving…":"Save Policy"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Account Modal */}
      {showAccount && (
        <div className="modal-backdrop" onClick={ev=>ev.target===ev.currentTarget&&setShowAccount(false)}>
          <div className="modal">
            <div className="modal-header"><span className="modal-title">New Admin Account</span><button className="btn ghost sm" onClick={()=>setShowAccount(false)}>✕</button></div>
            <form onSubmit={saveAccount}>
              <div className="modal-body">
                <div className="form-group"><label className="label">Full Name *</label><input className="input" required value={accountForm.useraccount_name} onChange={e=>setAccountForm(p=>({...p,useraccount_name:e.target.value}))} /></div>
                <div className="form-group"><label className="label">Email *</label><input className="input" type="email" required value={accountForm.useraccount_email} onChange={e=>setAccountForm(p=>({...p,useraccount_email:e.target.value}))} /></div>
                <div className="form-group"><label className="label">Username *</label><input className="input" required value={accountForm.useraccount_un} onChange={e=>setAccountForm(p=>({...p,useraccount_un:e.target.value}))} /></div>
                <div className="form-group">
                  <label className="label">Role *</label>
                  <select className="select" required value={accountForm.role_id} onChange={e=>setAccountForm(p=>({...p,role_id:e.target.value}))}>
                    <option value="">Select role…</option>
                    {roles.map((r:any)=><option key={r.role_id} value={r.role_id}>{r.role_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={()=>setShowAccount(false)}>Cancel</button>
                <button type="submit" className="btn primary" disabled={saving}>{saving?"Creating…":"Create Account"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
