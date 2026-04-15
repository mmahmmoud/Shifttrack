"use client";
import { useEffect, useState } from "react";

function todayStr() { return new Date().toISOString().split("T")[0]; }
function weekAheadStr() { return new Date(Date.now()+7*86400000).toISOString().split("T")[0]; }
function fmtTime(dt:any){ if(!dt) return "—"; const d=new Date(dt); return d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}); }

export default function ScheduleClient() {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [sites, setSites] = useState<any[]>([]);
  const [positions, setPositions] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"schedule"|"shifts"|"positions">("schedule");
  const [dateFrom, setDateFrom] = useState(todayStr());
  const [dateTo, setDateTo] = useState(weekAheadStr());
  const [msg, setMsg] = useState<{type:"ok"|"bad",text:string}|null>(null);

  // Modals
  const [showAssign, setShowAssign] = useState(false);
  const [showShift, setShowShift] = useState(false);
  const [showPosition, setShowPosition] = useState(false);

  // Forms
  const [assignForm, setAssignForm] = useState({ emppos_id:"", shift_id:"", scheduled_start:"", scheduled_end:"" });
  const [shiftForm, setShiftForm] = useState({ positions_id:"", shift_name:"", shift_start:"09:00", shift_end:"17:00", shift_duration_minutes:480, shift_break_minutes:0, shift_late_permission:0, shift_notes:"" });
  const [posForm, setPosForm] = useState({ sites_id:"", positions_name:"", positions_address:"", positions_long:"", positions_lat:"", postions_notes:"" });

  const [saving, setSaving] = useState(false);

  async function loadAll() {
    setLoading(true);
    const [a, e, s, p, sh] = await Promise.all([
      fetch(`/api/client/assignments?from=${dateFrom}&to=${dateTo}`).then(r=>r.json()),
      fetch("/api/client/employees").then(r=>r.json()),
      fetch("/api/client/sites").then(r=>r.json()),
      fetch("/api/client/positions").then(r=>r.json()),
      fetch("/api/client/shifts").then(r=>r.json()),
    ]);
    setLoading(false);
    setAssignments(a.assignments || []);
    setEmployees(e.employees || []);
    setSites(s.sites || []);
    setPositions(p.positions || []);
    setShifts(sh.shifts || []);
  }
  useEffect(()=>{ loadAll(); },[dateFrom,dateTo]);

  async function createAssignment(e:React.FormEvent) {
    e.preventDefault(); setSaving(true); setMsg(null);
    const res = await fetch("/api/client/assignments",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        emppos_id:Number(assignForm.emppos_id), shift_id:Number(assignForm.shift_id),
        scheduled_start:assignForm.scheduled_start, scheduled_end:assignForm.scheduled_end,
      }),
    });
    const d=await res.json(); setSaving(false);
    if(!res.ok){setMsg({type:"bad",text:d.error||"Failed"});return;}
    setMsg({type:"ok",text:"Assignment created."}); setShowAssign(false); loadAll();
  }

  async function createShift(e:React.FormEvent) {
    e.preventDefault(); setSaving(true); setMsg(null);
    const res = await fetch("/api/client/shifts",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({...shiftForm, positions_id:Number(shiftForm.positions_id), shift_duration_minutes:Number(shiftForm.shift_duration_minutes), shift_break_minutes:Number(shiftForm.shift_break_minutes), shift_late_permission:Number(shiftForm.shift_late_permission)}),
    });
    const d=await res.json(); setSaving(false);
    if(!res.ok){setMsg({type:"bad",text:d.error||"Failed"});return;}
    setMsg({type:"ok",text:"Shift template created."}); setShowShift(false); loadAll();
  }

  async function createPosition(e:React.FormEvent) {
    e.preventDefault(); setSaving(true); setMsg(null);
    const res = await fetch("/api/client/positions",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({...posForm, sites_id:Number(posForm.sites_id), positions_long:Number(posForm.positions_long), positions_lat:Number(posForm.positions_lat)}),
    });
    const d=await res.json(); setSaving(false);
    if(!res.ok){setMsg({type:"bad",text:d.error||"Failed"});return;}
    setMsg({type:"ok",text:"Position created."}); setShowPosition(false); loadAll();
  }

  // Build emppos options
  const empPosOptions = employees.flatMap((emp:any) =>
    emp.positions.map((ep:any)=>({
      label:`${emp.employee_fname} ${emp.employee_lname} — ${ep.position.positions_name} @ ${ep.position.site.site_name}`,
      value:ep.emppos_id,
    }))
  );

  const STATUS_COLOR:Record<string,string> = { present:"ok", absent:"bad", incomplete:"warn" };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Schedule</h1>
        <div className="page-actions">
          <button className="btn" onClick={()=>setShowPosition(true)}>+ Position</button>
          <button className="btn" onClick={()=>setShowShift(true)}>+ Shift Template</button>
          <button className="btn primary" onClick={()=>setShowAssign(true)}>+ Assign Shift</button>
        </div>
      </div>

      {msg && <div className={`notice ${msg.type}`} style={{marginBottom:16}}>{msg.text}</div>}

      {/* Tabs */}
      <div style={{display:"flex",gap:4,marginBottom:20,borderBottom:"1px solid var(--border)"}}>
        {(["schedule","shifts","positions"] as const).map(t=>(
          <button key={t} className={`btn ghost ${tab===t?"active":""}`} style={{borderRadius:"8px 8px 0 0",borderBottom:tab===t?"2px solid var(--accent)":"none",color:tab===t?"var(--accent)":"var(--muted)"}} onClick={()=>setTab(t)}>
            {t.charAt(0).toUpperCase()+t.slice(1)}
          </button>
        ))}
      </div>

      {tab==="schedule" && (
        <>
          <div className="search-bar" style={{marginBottom:16}}>
            <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
              <label className="label" style={{margin:0}}>From</label>
              <input className="input" type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} style={{width:160}} />
              <label className="label" style={{margin:0}}>To</label>
              <input className="input" type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} style={{width:160}} />
            </div>
          </div>
          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Date</th><th>Employee</th><th>Site / Position</th><th>Shift</th><th>Scheduled</th><th>Attendance</th></tr></thead>
                <tbody>
                  {loading && <tr><td colSpan={6} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>Loading…</td></tr>}
                  {!loading && assignments.length===0 && <tr><td colSpan={6} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>No assignments in this range</td></tr>}
                  {assignments.map((a:any)=>(
                    <tr key={a.assignment_id}>
                      <td style={{fontWeight:600}}>{new Date(a.work_date).toLocaleDateString([],{weekday:"short",month:"short",day:"numeric"})}</td>
                      <td>{a.emp_pos.employee.employee_fname} {a.emp_pos.employee.employee_lname}</td>
                      <td>
                        <div>{a.emp_pos.position.site.site_name}</div>
                        <div style={{fontSize:11,color:"var(--muted)"}}>{a.emp_pos.position.positions_name}</div>
                      </td>
                      <td style={{fontSize:12}}>{a.shift.shift_name||"Shift"}</td>
                      <td style={{fontSize:12,color:"var(--muted)"}}>
                        {fmtTime(a.scheduled_start)} — {fmtTime(a.scheduled_end)}
                      </td>
                      <td>
                        {a.attendance
                          ? <span className={`badge ${STATUS_COLOR[a.attendance.atten_status]||"muted"}`}>{a.attendance.atten_status}</span>
                          : <span className="badge muted">Pending</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab==="shifts" && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Position / Site</th><th>Start</th><th>End</th><th>Duration</th><th>Break</th><th>Late Grace</th></tr></thead>
              <tbody>
                {shifts.length===0 && <tr><td colSpan={7} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>No shift templates. Create one above.</td></tr>}
                {shifts.map((s:any)=>(
                  <tr key={s.shift_id}>
                    <td><strong>{s.shift_name||"Unnamed"}</strong></td>
                    <td><div>{s.position.site.site_name}</div><div style={{fontSize:11,color:"var(--muted)"}}>{s.position.positions_name}</div></td>
                    <td>{fmtTime(s.shift_start)}</td>
                    <td>{fmtTime(s.shift_end)}</td>
                    <td>{Math.floor(s.shift_duration_minutes/60)}h {s.shift_duration_minutes%60}m</td>
                    <td>{s.shift_break_minutes}m</td>
                    <td>{s.shift_late_permission}m</td>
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
              <thead><tr><th>Position</th><th>Site</th><th>Address</th><th>Coordinates</th><th>Employees</th><th>Shifts</th><th>Status</th></tr></thead>
              <tbody>
                {positions.length===0 && <tr><td colSpan={7} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>No positions yet.</td></tr>}
                {positions.map((p:any)=>(
                  <tr key={p.positions_id}>
                    <td><strong>{p.positions_name||"—"}</strong></td>
                    <td>{p.site.site_name}</td>
                    <td style={{fontSize:12,color:"var(--muted)"}}>{p.positions_address||"—"}</td>
                    <td style={{fontFamily:"monospace",fontSize:11,color:"var(--muted)"}}>{Number(p.positions_lat).toFixed(4)}, {Number(p.positions_long).toFixed(4)}</td>
                    <td>{p._count.emp_pos}</td>
                    <td>{p._count.shifts}</td>
                    <td><span className={`badge ${p.positions_suspended?"bad":"ok"}`}>{p.positions_suspended?"Suspended":"Active"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {showAssign && (
        <div className="modal-backdrop" onClick={ev=>ev.target===ev.currentTarget&&setShowAssign(false)}>
          <div className="modal">
            <div className="modal-header"><span className="modal-title">Assign Shift</span><button className="btn ghost sm" onClick={()=>setShowAssign(false)}>✕</button></div>
            <form onSubmit={createAssignment}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="label">Employee / Position *</label>
                  <select className="select" required value={assignForm.emppos_id} onChange={e=>setAssignForm(p=>({...p,emppos_id:e.target.value}))}>
                    <option value="">Select…</option>
                    {empPosOptions.map((o:any)=><option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="label">Shift Template *</label>
                  <select className="select" required value={assignForm.shift_id} onChange={e=>setAssignForm(p=>({...p,shift_id:e.target.value}))}>
                    <option value="">Select…</option>
                    {shifts.map((s:any)=><option key={s.shift_id} value={s.shift_id}>{s.shift_name||"Shift"} ({s.position.site.site_name})</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="label">Scheduled Start *</label><input className="input" type="datetime-local" required value={assignForm.scheduled_start} onChange={e=>setAssignForm(p=>({...p,scheduled_start:e.target.value}))} /></div>
                  <div className="form-group"><label className="label">Scheduled End *</label><input className="input" type="datetime-local" required value={assignForm.scheduled_end} onChange={e=>setAssignForm(p=>({...p,scheduled_end:e.target.value}))} /></div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={()=>setShowAssign(false)}>Cancel</button>
                <button type="submit" className="btn primary" disabled={saving}>{saving?"Saving…":"Assign"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Shift Template Modal */}
      {showShift && (
        <div className="modal-backdrop" onClick={ev=>ev.target===ev.currentTarget&&setShowShift(false)}>
          <div className="modal">
            <div className="modal-header"><span className="modal-title">New Shift Template</span><button className="btn ghost sm" onClick={()=>setShowShift(false)}>✕</button></div>
            <form onSubmit={createShift}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="label">Position *</label>
                  <select className="select" required value={shiftForm.positions_id} onChange={e=>setShiftForm(p=>({...p,positions_id:e.target.value}))}>
                    <option value="">Select…</option>
                    {positions.map((p:any)=><option key={p.positions_id} value={p.positions_id}>{p.positions_name} @ {p.site.site_name}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="label">Shift Name</label><input className="input" value={shiftForm.shift_name} onChange={e=>setShiftForm(p=>({...p,shift_name:e.target.value}))} placeholder="e.g. Morning Shift" /></div>
                <div className="form-row">
                  <div className="form-group"><label className="label">Start Time *</label><input className="input" type="time" required value={shiftForm.shift_start} onChange={e=>setShiftForm(p=>({...p,shift_start:e.target.value}))} /></div>
                  <div className="form-group"><label className="label">End Time *</label><input className="input" type="time" required value={shiftForm.shift_end} onChange={e=>setShiftForm(p=>({...p,shift_end:e.target.value}))} /></div>
                </div>
                <div className="form-row thirds">
                  <div className="form-group"><label className="label">Duration (min)</label><input className="input" type="number" min={1} value={shiftForm.shift_duration_minutes} onChange={e=>setShiftForm(p=>({...p,shift_duration_minutes:Number(e.target.value)}))} /></div>
                  <div className="form-group"><label className="label">Break (min)</label><input className="input" type="number" min={0} value={shiftForm.shift_break_minutes} onChange={e=>setShiftForm(p=>({...p,shift_break_minutes:Number(e.target.value)}))} /></div>
                  <div className="form-group"><label className="label">Late Grace (min)</label><input className="input" type="number" min={0} value={shiftForm.shift_late_permission} onChange={e=>setShiftForm(p=>({...p,shift_late_permission:Number(e.target.value)}))} /></div>
                </div>
                <div className="form-group"><label className="label">Notes</label><textarea className="textarea" value={shiftForm.shift_notes} onChange={e=>setShiftForm(p=>({...p,shift_notes:e.target.value}))} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={()=>setShowShift(false)}>Cancel</button>
                <button type="submit" className="btn primary" disabled={saving}>{saving?"Saving…":"Create"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Position Modal */}
      {showPosition && (
        <div className="modal-backdrop" onClick={ev=>ev.target===ev.currentTarget&&setShowPosition(false)}>
          <div className="modal">
            <div className="modal-header"><span className="modal-title">New Position</span><button className="btn ghost sm" onClick={()=>setShowPosition(false)}>✕</button></div>
            <form onSubmit={createPosition}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="label">Site *</label>
                  <select className="select" required value={posForm.sites_id} onChange={e=>setPosForm(p=>({...p,sites_id:e.target.value}))}>
                    <option value="">Select site…</option>
                    {sites.map((s:any)=><option key={s.site_id} value={s.site_id}>{s.site_name}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="label">Position Name *</label><input className="input" required value={posForm.positions_name} onChange={e=>setPosForm(p=>({...p,positions_name:e.target.value}))} /></div>
                <div className="form-group"><label className="label">Address</label><input className="input" value={posForm.positions_address} onChange={e=>setPosForm(p=>({...p,positions_address:e.target.value}))} /></div>
                <div className="form-row">
                  <div className="form-group"><label className="label">Latitude *</label><input className="input" type="number" step="any" required value={posForm.positions_lat} onChange={e=>setPosForm(p=>({...p,positions_lat:e.target.value}))} /></div>
                  <div className="form-group"><label className="label">Longitude *</label><input className="input" type="number" step="any" required value={posForm.positions_long} onChange={e=>setPosForm(p=>({...p,positions_long:e.target.value}))} /></div>
                </div>
                <div className="form-group"><label className="label">Notes</label><textarea className="textarea" value={posForm.postions_notes} onChange={e=>setPosForm(p=>({...p,postions_notes:e.target.value}))} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={()=>setShowPosition(false)}>Cancel</button>
                <button type="submit" className="btn primary" disabled={saving}>{saving?"Saving…":"Create"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
