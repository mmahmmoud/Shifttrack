"use client";
import { useEffect, useState } from "react";

function todayStr(){ return new Date().toISOString().split("T")[0]; }
function monthStartStr(){ const d=new Date(); d.setDate(1); return d.toISOString().split("T")[0]; }
function fmtDateTime(dt?:string){ if(!dt) return "—"; return new Date(dt).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}); }
function fmtMins(m:number){ if(!m) return "—"; return `${Math.floor(m/60)}h ${m%60}m`; }

const STATUS_BADGE:Record<string,string>={ present:"ok", absent:"bad", incomplete:"warn" };

export default function AttendanceClient() {
  const [records, setRecords] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [dateFrom, setDateFrom] = useState(monthStartStr());
  const [dateTo, setDateTo] = useState(todayStr());
  const [status, setStatus] = useState("");

  async function load(p=1) {
    setLoading(true);
    const params = new URLSearchParams({ from:dateFrom, to:dateTo, page:String(p) });
    if(status) params.set("status",status);
    const res = await fetch(`/api/client/attendance?${params}`);
    const d = await res.json();
    setLoading(false);
    if(!d.error){ setRecords(d.records||[]); setTotal(d.total||0); setPages(d.pages||1); }
  }

  useEffect(()=>{ setPage(1); load(1); },[dateFrom,dateTo,status]);

  function goPage(p:number){ setPage(p); load(p); }

  function exportCSV(){
    const params=new URLSearchParams({from:dateFrom,to:dateTo});
    window.open(`/api/client/attendance/export?${params}`);
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <div className="page-actions">
          <button className="btn" onClick={exportCSV}>⬇ Export CSV</button>
        </div>
      </div>

      <div className="search-bar" style={{flexWrap:"wrap",gap:10}}>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          <label className="label" style={{margin:0,whiteSpace:"nowrap"}}>From</label>
          <input className="input" type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} style={{width:155}} />
          <label className="label" style={{margin:0,whiteSpace:"nowrap"}}>To</label>
          <input className="input" type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} style={{width:155}} />
        </div>
        <select className="select" value={status} onChange={e=>setStatus(e.target.value)} style={{width:160}}>
          <option value="">All Statuses</option>
          <option value="present">Present</option>
          <option value="absent">Absent</option>
          <option value="incomplete">Incomplete</option>
        </select>
        <span style={{color:"var(--muted)",fontSize:13,marginLeft:"auto"}}>{total} record{total!==1?"s":""}</span>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th><th>Employee</th><th>Site / Shift</th>
                <th>Check In</th><th>Check Out</th><th>Work</th>
                <th>Late</th><th>Overtime</th><th>Status</th><th>Source</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={10} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>Loading…</td></tr>}
              {!loading && records.length===0 && <tr><td colSpan={10} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>No attendance records found</td></tr>}
              {records.map((r:any)=>(
                <tr key={r.atte_id}>
                  <td style={{fontWeight:600,whiteSpace:"nowrap"}}>{r.atten_date ? new Date(r.atten_date).toLocaleDateString([],{month:"short",day:"numeric",year:"numeric"}) : "—"}</td>
                  <td>
                    <strong>{r.assignment.emp_pos.employee.employee_fname} {r.assignment.emp_pos.employee.employee_lname}</strong>
                    <div style={{fontSize:11,color:"var(--muted)"}}>{r.assignment.emp_pos.employee.employee_phone}</div>
                  </td>
                  <td>
                    <div>{r.assignment.emp_pos.position.site.site_name}</div>
                    <div style={{fontSize:11,color:"var(--muted)"}}>{r.assignment.shift.shift_name||"Shift"}</div>
                  </td>
                  <td style={{fontSize:12}}>
                    {fmtDateTime(r.atte_checkinAt)}
                    {r.atten_checkinOutside && <span className="badge warn" style={{marginLeft:4,fontSize:10}}>Outside</span>}
                  </td>
                  <td style={{fontSize:12}}>
                    {fmtDateTime(r.atte_checkoutAt)}
                    {r.atten_checkoutOutside && <span className="badge warn" style={{marginLeft:4,fontSize:10}}>Outside</span>}
                  </td>
                  <td>{fmtMins(r.atten_workminutes)}</td>
                  <td>{r.atten_late_minutes>0 ? <span style={{color:"var(--bad)",fontWeight:600}}>{r.atten_late_minutes}m</span> : <span style={{color:"var(--muted)"}}>—</span>}</td>
                  <td>{r.atten_overtime_minutes>0 ? <span style={{color:"var(--warn)",fontWeight:600}}>{r.atten_overtime_minutes}m</span> : <span style={{color:"var(--muted)"}}>—</span>}</td>
                  <td><span className={`badge ${STATUS_BADGE[r.atten_status]||"muted"}`}>{r.atten_status||"—"}</span></td>
                  <td style={{fontSize:11,color:"var(--muted)"}}>{r.atten_source||"—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages>1 && (
          <div style={{display:"flex",gap:6,padding:"12px 16px",borderTop:"1px solid var(--border)",justifyContent:"center"}}>
            <button className="btn sm" disabled={page<=1} onClick={()=>goPage(page-1)}>← Prev</button>
            <span style={{padding:"5px 10px",fontSize:13,color:"var(--muted)"}}>Page {page} of {pages}</span>
            <button className="btn sm" disabled={page>=pages} onClick={()=>goPage(page+1)}>Next →</button>
          </div>
        )}
      </div>
    </>
  );
}
