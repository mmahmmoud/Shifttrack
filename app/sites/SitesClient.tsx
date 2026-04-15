"use client";
import { useEffect, useState } from "react";

export default function SitesClient() {
  const [sites, setSites] = useState<any[]>([]);
  const [positions, setPositions] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [empPos, setEmpPos] = useState<any[]>([]);
  const [tab, setTab] = useState<"sites"|"positions"|"assignments">("sites");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{type:"ok"|"bad",text:string}|null>(null);

  // Site form
  const [showSite, setShowSite] = useState(false);
  const [siteForm, setSiteForm] = useState({ site_name:"", site_address:"", site_country:"UAE", site_city:"Dubai", site_phone:"", site_email:"", site_lat:"", site_long:"", site_radius:"150", site_break_paid:false, site_break_minutes:60, site_notes:"" });

  // Position form
  const [showPos, setShowPos] = useState(false);
  const [posForm, setPosForm] = useState({ sites_id:"", positions_name:"", positions_address:"", positions_lat:"", positions_long:"", postions_notes:"" });

  // EmpPos form
  const [showEmpPos, setShowEmpPos] = useState(false);
  const [empPosForm, setEmpPosForm] = useState({ employee_id:"", positions_id:"" });
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    setLoading(true);
    const [s,p,e,ep] = await Promise.all([
      fetch("/api/client/sites").then(r=>r.json()),
      fetch("/api/client/positions").then(r=>r.json()),
      fetch("/api/client/employees").then(r=>r.json()),
      fetch("/api/client/emppos").then(r=>r.json()),
    ]);
    setLoading(false);
    setSites(s.sites||[]); setPositions(p.positions||[]);
    setEmployees(e.employees||[]); setEmpPos(ep.empPos||[]);
  }
  useEffect(()=>{ loadAll(); },[]);

  async function createSite(e:React.FormEvent) {
    e.preventDefault(); setSaving(true); setMsg(null);
    const res = await fetch("/api/client/sites",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({...siteForm,site_lat:Number(siteForm.site_lat)||0,site_long:Number(siteForm.site_long)||0,site_radius:Number(siteForm.site_radius),site_break_minutes:Number(siteForm.site_break_minutes)}),
    });
    const d=await res.json(); setSaving(false);
    if(!res.ok){setMsg({type:"bad",text:d.error||"Failed"});return;}
    setMsg({type:"ok",text:"Site created."}); setShowSite(false); loadAll();
  }

  async function createPosition(e:React.FormEvent) {
    e.preventDefault(); setSaving(true); setMsg(null);
    const res = await fetch("/api/client/positions",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({...posForm,sites_id:Number(posForm.sites_id),positions_lat:Number(posForm.positions_lat),positions_long:Number(posForm.positions_long)}),
    });
    const d=await res.json(); setSaving(false);
    if(!res.ok){setMsg({type:"bad",text:d.error||"Failed"});return;}
    setMsg({type:"ok",text:"Position created."}); setShowPos(false); loadAll();
  }

  async function assignEmpPos(e:React.FormEvent) {
    e.preventDefault(); setSaving(true); setMsg(null);
    const res = await fetch("/api/client/emppos",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({employee_id:Number(empPosForm.employee_id),positions_id:Number(empPosForm.positions_id)}),
    });
    const d=await res.json(); setSaving(false);
    if(!res.ok){setMsg({type:"bad",text:d.error||"Failed"});return;}
    setMsg({type:"ok",text:"Employee assigned to position."}); setShowEmpPos(false); loadAll();
  }

  async function removeEmpPos(id:number) {
    if(!confirm("Remove this assignment?")) return;
    await fetch(`/api/client/emppos?id=${id}`,{method:"DELETE"});
    loadAll();
  }

  async function toggleSite(id:number, suspended:boolean) {
    await fetch(`/api/client/sites/${id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({site_suspended:!suspended})});
    loadAll();
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Sites & Positions</h1>
        <div className="page-actions">
          {tab==="sites" && <button className="btn primary" onClick={()=>setShowSite(true)}>+ Add Site</button>}
          {tab==="positions" && <button className="btn primary" onClick={()=>setShowPos(true)}>+ Add Position</button>}
          {tab==="assignments" && <button className="btn primary" onClick={()=>setShowEmpPos(true)}>+ Assign Employee</button>}
        </div>
      </div>

      {msg && <div className={`notice ${msg.type}`} style={{marginBottom:16}}>{msg.text}</div>}

      <div style={{display:"flex",gap:4,marginBottom:20,borderBottom:"1px solid var(--border)"}}>
        {(["sites","positions","assignments"] as const).map(t=>(
          <button key={t} className="btn ghost" style={{borderRadius:"8px 8px 0 0",borderBottom:tab===t?"2px solid var(--accent)":"none",color:tab===t?"var(--accent)":"var(--muted)"}} onClick={()=>setTab(t)}>
            {t==="sites"?"Sites":t==="positions"?"Positions":"Employee Assignments"}
          </button>
        ))}
      </div>

      {tab==="sites" && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Address</th><th>GPS</th><th>Radius</th><th>Break</th><th>Positions</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {loading && <tr><td colSpan={8} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>Loading…</td></tr>}
                {!loading && sites.length===0 && <tr><td colSpan={8} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>No sites yet</td></tr>}
                {sites.map((s:any)=>(
                  <tr key={s.site_id}>
                    <td><strong>{s.site_name}</strong><div style={{fontSize:11,color:"var(--muted)"}}>{s.site_city}, {s.site_country}</div></td>
                    <td style={{fontSize:12,color:"var(--muted)"}}>{s.site_address||"—"}</td>
                    <td style={{fontFamily:"monospace",fontSize:11,color:"var(--muted)"}}>{Number(s.site_lat).toFixed(4)}, {Number(s.site_long).toFixed(4)}</td>
                    <td>{s.site_radius ? `${s.site_radius}m` : "—"}</td>
                    <td>{s.site_break_minutes}m {s.site_break_paid?"(paid)":"(unpaid)"}</td>
                    <td>{s._count.positions}</td>
                    <td><span className={`badge ${s.site_suspended?"bad":"ok"}`}>{s.site_suspended?"Suspended":"Active"}</span></td>
                    <td><button className={`btn sm ${s.site_suspended?"":"danger"}`} onClick={()=>toggleSite(s.site_id,s.site_suspended)}>{s.site_suspended?"Activate":"Suspend"}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab==="positions" && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Position</th><th>Site</th><th>Address</th><th>GPS</th><th>Employees</th><th>Status</th></tr></thead>
              <tbody>
                {positions.length===0 && <tr><td colSpan={6} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>No positions yet</td></tr>}
                {positions.map((p:any)=>(
                  <tr key={p.positions_id}>
                    <td><strong>{p.positions_name||"Unnamed"}</strong></td>
                    <td>{p.site.site_name}</td>
                    <td style={{fontSize:12,color:"var(--muted)"}}>{p.positions_address||"—"}</td>
                    <td style={{fontFamily:"monospace",fontSize:11,color:"var(--muted)"}}>{Number(p.positions_lat).toFixed(4)}, {Number(p.positions_long).toFixed(4)}</td>
                    <td>{p._count.emp_pos}</td>
                    <td><span className={`badge ${p.positions_suspended?"bad":"ok"}`}>{p.positions_suspended?"Suspended":"Active"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab==="assignments" && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Employee</th><th>Position</th><th>Site</th><th>Status</th><th>Assigned</th><th></th></tr></thead>
              <tbody>
                {empPos.length===0 && <tr><td colSpan={6} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>No employee-position assignments</td></tr>}
                {empPos.map((ep:any)=>(
                  <tr key={ep.emppos_id}>
                    <td><strong>{ep.employee.employee_fname} {ep.employee.employee_lname}</strong><div style={{fontSize:11,color:"var(--muted)"}}>{ep.employee.employee_phone}</div></td>
                    <td>{ep.position.positions_name||"—"}</td>
                    <td>{ep.position.site.site_name}</td>
                    <td><span className={`badge ${ep.emppos_suspended?"bad":"ok"}`}>{ep.emppos_suspended?"Suspended":"Active"}</span></td>
                    <td style={{fontSize:12,color:"var(--muted)"}}>{new Date(ep.created_at).toLocaleDateString()}</td>
                    <td><button className="btn sm danger" onClick={()=>removeEmpPos(ep.emppos_id)}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Site Modal */}
      {showSite && (
        <div className="modal-backdrop" onClick={ev=>ev.target===ev.currentTarget&&setShowSite(false)}>
          <div className="modal" style={{maxWidth:560}}>
            <div className="modal-header"><span className="modal-title">New Site</span><button className="btn ghost sm" onClick={()=>setShowSite(false)}>✕</button></div>
            <form onSubmit={createSite}>
              <div className="modal-body">
                <div className="form-group"><label className="label">Site Name *</label><input className="input" required value={siteForm.site_name} onChange={e=>setSiteForm(p=>({...p,site_name:e.target.value}))} /></div>
                <div className="form-group"><label className="label">Address *</label><input className="input" required value={siteForm.site_address} onChange={e=>setSiteForm(p=>({...p,site_address:e.target.value}))} /></div>
                <div className="form-row"><div className="form-group"><label className="label">City</label><input className="input" value={siteForm.site_city} onChange={e=>setSiteForm(p=>({...p,site_city:e.target.value}))} /></div><div className="form-group"><label className="label">Country</label><input className="input" value={siteForm.site_country} onChange={e=>setSiteForm(p=>({...p,site_country:e.target.value}))} /></div></div>
                <div className="form-row"><div className="form-group"><label className="label">Phone</label><input className="input" value={siteForm.site_phone} onChange={e=>setSiteForm(p=>({...p,site_phone:e.target.value}))} /></div><div className="form-group"><label className="label">Email</label><input className="input" type="email" value={siteForm.site_email} onChange={e=>setSiteForm(p=>({...p,site_email:e.target.value}))} /></div></div>
                <div className="form-row thirds">
                  <div className="form-group"><label className="label">Latitude *</label><input className="input" type="number" step="any" required value={siteForm.site_lat} onChange={e=>setSiteForm(p=>({...p,site_lat:e.target.value}))} placeholder="25.1972" /></div>
                  <div className="form-group"><label className="label">Longitude *</label><input className="input" type="number" step="any" required value={siteForm.site_long} onChange={e=>setSiteForm(p=>({...p,site_long:e.target.value}))} placeholder="55.2744" /></div>
                  <div className="form-group"><label className="label">Radius (m)</label><input className="input" type="number" min={10} value={siteForm.site_radius} onChange={e=>setSiteForm(p=>({...p,site_radius:e.target.value}))} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="label">Break Paid</label><select className="select" value={siteForm.site_break_paid?"yes":"no"} onChange={e=>setSiteForm(p=>({...p,site_break_paid:e.target.value==="yes"}))}><option value="no">No (unpaid)</option><option value="yes">Yes (paid)</option></select></div>
                  <div className="form-group"><label className="label">Break Minutes</label><input className="input" type="number" min={0} value={siteForm.site_break_minutes} onChange={e=>setSiteForm(p=>({...p,site_break_minutes:Number(e.target.value)}))} /></div>
                </div>
                <div className="form-group"><label className="label">Notes</label><textarea className="textarea" value={siteForm.site_notes} onChange={e=>setSiteForm(p=>({...p,site_notes:e.target.value}))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn" onClick={()=>setShowSite(false)}>Cancel</button><button type="submit" className="btn primary" disabled={saving}>{saving?"Saving…":"Create Site"}</button></div>
            </form>
          </div>
        </div>
      )}

      {/* Position Modal */}
      {showPos && (
        <div className="modal-backdrop" onClick={ev=>ev.target===ev.currentTarget&&setShowPos(false)}>
          <div className="modal">
            <div className="modal-header"><span className="modal-title">New Position</span><button className="btn ghost sm" onClick={()=>setShowPos(false)}>✕</button></div>
            <form onSubmit={createPosition}>
              <div className="modal-body">
                <div className="form-group"><label className="label">Site *</label><select className="select" required value={posForm.sites_id} onChange={e=>setPosForm(p=>({...p,sites_id:e.target.value}))}><option value="">Select site…</option>{sites.map((s:any)=><option key={s.site_id} value={s.site_id}>{s.site_name}</option>)}</select></div>
                <div className="form-group"><label className="label">Position Name *</label><input className="input" required value={posForm.positions_name} onChange={e=>setPosForm(p=>({...p,positions_name:e.target.value}))} /></div>
                <div className="form-group"><label className="label">Address</label><input className="input" value={posForm.positions_address} onChange={e=>setPosForm(p=>({...p,positions_address:e.target.value}))} /></div>
                <div className="form-row">
                  <div className="form-group"><label className="label">Latitude *</label><input className="input" type="number" step="any" required value={posForm.positions_lat} onChange={e=>setPosForm(p=>({...p,positions_lat:e.target.value}))} /></div>
                  <div className="form-group"><label className="label">Longitude *</label><input className="input" type="number" step="any" required value={posForm.positions_long} onChange={e=>setPosForm(p=>({...p,positions_long:e.target.value}))} /></div>
                </div>
                <div className="form-group"><label className="label">Notes</label><textarea className="textarea" value={posForm.postions_notes} onChange={e=>setPosForm(p=>({...p,postions_notes:e.target.value}))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn" onClick={()=>setShowPos(false)}>Cancel</button><button type="submit" className="btn primary" disabled={saving}>{saving?"Saving…":"Create Position"}</button></div>
            </form>
          </div>
        </div>
      )}

      {/* EmpPos Modal */}
      {showEmpPos && (
        <div className="modal-backdrop" onClick={ev=>ev.target===ev.currentTarget&&setShowEmpPos(false)}>
          <div className="modal">
            <div className="modal-header"><span className="modal-title">Assign Employee to Position</span><button className="btn ghost sm" onClick={()=>setShowEmpPos(false)}>✕</button></div>
            <form onSubmit={assignEmpPos}>
              <div className="modal-body">
                <div className="notice info" style={{marginBottom:14}}>This links an employee to a position so they can be scheduled for shifts at that location.</div>
                <div className="form-group"><label className="label">Employee *</label><select className="select" required value={empPosForm.employee_id} onChange={e=>setEmpPosForm(p=>({...p,employee_id:e.target.value}))}><option value="">Select employee…</option>{employees.filter((e:any)=>!e.employee_suspended).map((e:any)=><option key={e.employee_id} value={e.employee_id}>{e.employee_fname} {e.employee_lname}</option>)}</select></div>
                <div className="form-group"><label className="label">Position *</label><select className="select" required value={empPosForm.positions_id} onChange={e=>setEmpPosForm(p=>({...p,positions_id:e.target.value}))}><option value="">Select position…</option>{positions.map((p:any)=><option key={p.positions_id} value={p.positions_id}>{p.positions_name} @ {p.site.site_name}</option>)}</select></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn" onClick={()=>setShowEmpPos(false)}>Cancel</button><button type="submit" className="btn primary" disabled={saving}>{saving?"Assigning…":"Assign"}</button></div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
