"use client";
import { useEffect, useState } from "react";

function fmtMins(m: number) { if (!m) return "0h 0m"; return `${Math.floor(m/60)}h ${m%60}m`; }
function monthStart() { const d=new Date(); d.setDate(1); return d.toISOString().split("T")[0]; }
function today() { return new Date().toISOString().split("T")[0]; }

export default function ReportsClient() {
  const [data, setData] = useState<any>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [sites, setSites] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [dateFrom, setDateFrom] = useState(monthStart());
  const [dateTo, setDateTo] = useState(today());
  const [empFilter, setEmpFilter] = useState("");
  const [siteFilter, setSiteFilter] = useState("");
  const [expanded, setExpanded] = useState<number|null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/client/employees").then(r=>r.json()),
      fetch("/api/client/sites").then(r=>r.json()),
    ]).then(([e,s])=>{ setEmployees(e.employees||[]); setSites(s.sites||[]); });
  },[]);

  async function load() {
    setLoading(true);
    const p = new URLSearchParams({ from:dateFrom, to:dateTo });
    if(empFilter) p.set("employee_id",empFilter);
    if(siteFilter) p.set("site_id",siteFilter);
    const res = await fetch(`/api/client/reports?${p}`);
    const d = await res.json();
    setLoading(false);
    if(!d.error) setData(d);
  }
  useEffect(()=>{ load(); },[dateFrom,dateTo,empFilter,siteFilter]);

  function exportCSV() {
    const p = new URLSearchParams({ from:dateFrom, to:dateTo });
    if(empFilter) p.set("employee_id",empFilter);
    window.open(`/api/client/attendance/export?${p}`);
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
        <div className="page-actions">
          <button className="btn" onClick={exportCSV}>⬇ Export CSV</button>
        </div>
      </div>

      {/* Filters */}
      <div className="card card-body" style={{marginBottom:16}}>
        <div style={{display:"flex",gap:12,flexWrap:"wrap",alignItems:"flex-end"}}>
          <div className="form-group" style={{margin:0}}>
            <label className="label">From</label>
            <input className="input" type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} style={{width:155}} />
          </div>
          <div className="form-group" style={{margin:0}}>
            <label className="label">To</label>
            <input className="input" type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} style={{width:155}} />
          </div>
          <div className="form-group" style={{margin:0}}>
            <label className="label">Employee</label>
            <select className="select" value={empFilter} onChange={e=>setEmpFilter(e.target.value)} style={{width:200}}>
              <option value="">All Employees</option>
              {employees.map((e:any)=><option key={e.employee_id} value={e.employee_id}>{e.employee_fname} {e.employee_lname}</option>)}
            </select>
          </div>
          <div className="form-group" style={{margin:0}}>
            <label className="label">Site</label>
            <select className="select" value={siteFilter} onChange={e=>setSiteFilter(e.target.value)} style={{width:200}}>
              <option value="">All Sites</option>
              {sites.map((s:any)=><option key={s.site_id} value={s.site_id}>{s.site_name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Summary */}
      {data && (
        <div className="stats-grid" style={{marginBottom:16}}>
          <div className="stat-card"><div className="stat-label">Total Records</div><div className="stat-value">{data.summary.totalRecords}</div></div>
          <div className="stat-card"><div className="stat-label">Present</div><div className="stat-value" style={{color:"var(--ok)"}}>{data.summary.presentCount}</div></div>
          <div className="stat-card"><div className="stat-label">Absent</div><div className="stat-value" style={{color:"var(--bad)"}}>{data.summary.absentCount}</div></div>
          <div className="stat-card"><div className="stat-label">Total Work Time</div><div className="stat-value" style={{fontSize:20}}>{fmtMins(data.summary.totalWorkMinutes)}</div></div>
          <div className="stat-card"><div className="stat-label">Total Late</div><div className="stat-value" style={{fontSize:20,color:"var(--bad)"}}>{fmtMins(data.summary.totalLate)}</div></div>
          <div className="stat-card"><div className="stat-label">Total Overtime</div><div className="stat-value" style={{fontSize:20,color:"var(--warn)"}}>{fmtMins(data.summary.totalOvertime)}</div></div>
        </div>
      )}

      {/* Per-employee breakdown */}
      <div className="card">
        <div className="card-header"><span className="card-title">Employee Summary</span></div>
        {loading && <div style={{textAlign:"center",padding:32,color:"var(--muted)"}}>Loading…</div>}
        {data?.byEmployee?.length === 0 && <div style={{textAlign:"center",padding:32,color:"var(--muted)"}}>No data for this period</div>}
        {data?.byEmployee?.map((emp:any)=>(
          <div key={emp.employee_id} style={{borderBottom:"1px solid var(--border)"}}>
            <div
              style={{padding:"14px 20px",display:"flex",gap:16,alignItems:"center",cursor:"pointer",background:expanded===emp.employee_id?"var(--accent-weak)":"transparent"}}
              onClick={()=>setExpanded(expanded===emp.employee_id?null:emp.employee_id)}
            >
              <div style={{flex:1}}>
                <strong>{emp.name}</strong>
                <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>
                  {emp.present_days} present · {emp.absent_days} absent · {emp.incomplete_days} incomplete
                </div>
              </div>
              <div style={{display:"flex",gap:20,fontSize:13}}>
                <div><span style={{color:"var(--muted)"}}>Work: </span><strong>{fmtMins(emp.total_work_minutes)}</strong></div>
                <div><span style={{color:"var(--muted)"}}>Late: </span><strong style={{color:emp.total_late_minutes>0?"var(--bad)":"inherit"}}>{fmtMins(emp.total_late_minutes)}</strong></div>
                <div><span style={{color:"var(--muted)"}}>OT: </span><strong style={{color:emp.total_overtime_minutes>0?"var(--warn)":"inherit"}}>{fmtMins(emp.total_overtime_minutes)}</strong></div>
              </div>
              <div style={{fontSize:16}}>{expanded===emp.employee_id?"▲":"▼"}</div>
            </div>
            {expanded===emp.employee_id && (
              <div style={{padding:"0 20px 16px"}}>
                <table className="table" style={{fontSize:12}}>
                  <thead><tr><th>Date</th><th>Site</th><th>Shift</th><th>Check In</th><th>Check Out</th><th>Work</th><th>Late</th><th>OT</th><th>Status</th></tr></thead>
                  <tbody>
                    {emp.records.map((r:any,i:number)=>(
                      <tr key={i}>
                        <td>{r.date ? new Date(r.date).toLocaleDateString() : "—"}</td>
                        <td>{r.site}</td>
                        <td>{r.shift||"—"}</td>
                        <td>{r.checkin ? new Date(r.checkin).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}</td>
                        <td>{r.checkout ? new Date(r.checkout).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}</td>
                        <td>{fmtMins(r.work_minutes)}</td>
                        <td style={{color:r.late_minutes>0?"var(--bad)":"inherit"}}>{r.late_minutes>0?`${r.late_minutes}m`:"—"}</td>
                        <td style={{color:r.overtime>0?"var(--warn)":"inherit"}}>{r.overtime>0?`${r.overtime}m`:"—"}</td>
                        <td><span className={`badge ${r.status==="present"?"ok":r.status==="absent"?"bad":"warn"}`}>{r.status}</span>
                          {r.outside&&<span className="badge warn" style={{marginLeft:4,fontSize:10}}>Outside</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
