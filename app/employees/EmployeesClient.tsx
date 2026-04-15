"use client";
import { useEffect, useState } from "react";

export default function EmployeesClient() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [msg, setMsg] = useState<{type:"ok"|"bad",text:string}|null>(null);
  const [creds, setCreds] = useState<{username:string,password:string}|null>(null);
  const [form, setForm] = useState({
    employee_fname:"", employee_lname:"", employee_gender:"Male",
    employee_DOB:"", employee_phone:"", employee_email:"",
    employee_country:"", employee_city:"", employee_address:"",
    employee_un:"", employee_start_date:"", employee_notes:"",
  });
  const [creating, setCreating] = useState(false);

  function f(k: string, v: string) { setForm(p=>({...p,[k]:v})); }

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/client/employees?q=${encodeURIComponent(search)}`);
    const d = await res.json();
    setLoading(false);
    if (!d.error) setEmployees(d.employees || []);
  }

  useEffect(() => { load(); }, [search]);

  async function createEmployee(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true); setMsg(null);
    const res = await fetch("/api/client/employees", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify(form),
    });
    const d = await res.json();
    setCreating(false);
    if (!res.ok) { setMsg({type:"bad",text:d.error||"Failed"}); return; }
    setMsg({type:"ok",text:`Employee created.`});
    setCreds(d.credentials);
    setShowCreate(false);
    load();
  }

  async function toggleSuspend(id: number, suspended: boolean) {
    await fetch(`/api/client/employees/${id}`, {
      method:"PATCH", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ employee_suspended: !suspended }),
    });
    load();
  }

  async function resetPassword(id: number) {
    const res = await fetch(`/api/client/employees/${id}`, {
      method:"PATCH", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ reset_password: true }),
    });
    const d = await res.json();
    if (d.newPassword) {
      setCreds({ username: "", password: d.newPassword });
      setMsg({type:"ok",text:`Password reset. New password: ${d.newPassword}`});
    }
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <div className="page-actions">
          <button className="btn primary" onClick={() => setShowCreate(true)}>+ Add Employee</button>
        </div>
      </div>

      {msg && <div className={`notice ${msg.type}`} style={{marginBottom:16}}>{msg.text}</div>}
      {creds && (
        <div className="notice info" style={{marginBottom:16}}>
          🔑 Credentials — Username: <strong>{creds.username || "(unchanged)"}</strong> &nbsp; Password: <strong>{creds.password}</strong>
          <button className="btn sm ghost" style={{marginLeft:12}} onClick={() => setCreds(null)}>Dismiss</button>
        </div>
      )}

      <div className="search-bar">
        <input className="input search-input" placeholder="Search employees…" value={search} onChange={e=>setSearch(e.target.value)} />
        <span style={{color:"var(--muted)",fontSize:13}}>{employees.length} employee{employees.length!==1?"s":""}</span>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Username</th><th>Phone</th><th>Positions</th><th>Status</th><th>Started</th><th></th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={7} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>Loading…</td></tr>}
              {!loading && employees.length === 0 && (
                <tr><td colSpan={7} className="empty">No employees found</td></tr>
              )}
              {employees.map((e:any) => (
                <tr key={e.employee_id}>
                  <td>
                    <strong>{e.employee_fname} {e.employee_lname}</strong>
                    <div style={{fontSize:11,color:"var(--muted)"}}>{e.employee_email}</div>
                  </td>
                  <td style={{fontFamily:"monospace",fontSize:12}}>{e.employee_un}</td>
                  <td>{e.employee_phone}</td>
                  <td>
                    {e.positions.map((p:any) => (
                      <div key={p.emppos_id} style={{fontSize:11,color:"var(--muted)"}}>
                        {p.position.positions_name} @ {p.position.site.site_name}
                      </div>
                    ))}
                    {e.positions.length === 0 && <span style={{color:"var(--muted)",fontSize:12}}>—</span>}
                  </td>
                  <td>
                    <span className={`badge ${e.employee_suspended?"bad":"ok"}`}>
                      {e.employee_suspended?"Suspended":"Active"}
                    </span>
                  </td>
                  <td style={{fontSize:12,color:"var(--muted)"}}>{new Date(e.employee_start_date).toLocaleDateString()}</td>
                  <td style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    <button className={`btn sm ${e.employee_suspended?"":"danger"}`} onClick={() => toggleSuspend(e.employee_id, e.employee_suspended)}>
                      {e.employee_suspended?"Activate":"Suspend"}
                    </button>
                    <button className="btn sm" onClick={() => resetPassword(e.employee_id)}>Reset PW</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <div className="modal-backdrop" onClick={ev => ev.target === ev.currentTarget && setShowCreate(false)}>
          <div className="modal" style={{maxWidth:580}}>
            <div className="modal-header">
              <span className="modal-title">New Employee</span>
              <button className="btn ghost sm" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <form onSubmit={createEmployee}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group"><label className="label">First Name *</label><input className="input" required value={form.employee_fname} onChange={e=>f("employee_fname",e.target.value)} /></div>
                  <div className="form-group"><label className="label">Last Name *</label><input className="input" required value={form.employee_lname} onChange={e=>f("employee_lname",e.target.value)} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="label">Gender</label>
                    <select className="select" value={form.employee_gender} onChange={e=>f("employee_gender",e.target.value)}>
                      <option>Male</option><option>Female</option><option>Other</option>
                    </select>
                  </div>
                  <div className="form-group"><label className="label">Date of Birth *</label><input className="input" type="date" required value={form.employee_DOB} onChange={e=>f("employee_DOB",e.target.value)} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="label">Phone *</label><input className="input" required value={form.employee_phone} onChange={e=>f("employee_phone",e.target.value)} /></div>
                  <div className="form-group"><label className="label">Email *</label><input className="input" type="email" required value={form.employee_email} onChange={e=>f("employee_email",e.target.value)} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="label">Country *</label><input className="input" required value={form.employee_country} onChange={e=>f("employee_country",e.target.value)} /></div>
                  <div className="form-group"><label className="label">City *</label><input className="input" required value={form.employee_city} onChange={e=>f("employee_city",e.target.value)} /></div>
                </div>
                <div className="form-group"><label className="label">Address *</label><input className="input" required value={form.employee_address} onChange={e=>f("employee_address",e.target.value)} /></div>
                <div className="form-row">
                  <div className="form-group"><label className="label">Username *</label><input className="input" required value={form.employee_un} onChange={e=>f("employee_un",e.target.value)} placeholder="Login username" /></div>
                  <div className="form-group"><label className="label">Start Date *</label><input className="input" type="date" required value={form.employee_start_date} onChange={e=>f("employee_start_date",e.target.value)} /></div>
                </div>
                <div className="form-group"><label className="label">Notes</label><textarea className="textarea" value={form.employee_notes} onChange={e=>f("employee_notes",e.target.value)} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn primary" disabled={creating}>{creating?"Creating…":"Create Employee"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
