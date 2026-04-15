"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

function isoDate(d:Date){ return d.toISOString().split("T")[0]; }
function fmtTime(dt:any){ if(!dt) return "—"; return new Date(dt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}); }

const STATUS_BADGE:Record<string,string>={ present:"ok", absent:"bad", incomplete:"warn" };

export default function EmployeeScheduleClient() {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [dateFrom, setDateFrom] = useState(isoDate(new Date()));
  const [dateTo, setDateTo] = useState(isoDate(new Date(Date.now()+14*86400000)));

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/employee/schedule?from=${dateFrom}&to=${dateTo}`);
    const d = await res.json();
    setLoading(false);
    if(!d.error) setAssignments(d.assignments||[]);
  }
  useEffect(()=>{ load(); },[dateFrom,dateTo]);

  // Group by date
  const grouped = assignments.reduce((acc:Record<string,any[]>,a:any)=>{
    const date = isoDate(new Date(a.work_date));
    if(!acc[date]) acc[date]=[];
    acc[date].push(a);
    return acc;
  },{});

  return (
    <>
      <div className="page-header">
        <Link href="/employee" className="btn ghost sm">← Back</Link>
        <h1 className="page-title">My Schedule</h1>
      </div>

      <div className="search-bar" style={{marginBottom:20}}>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          <label className="label" style={{margin:0}}>From</label>
          <input className="input" type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} style={{width:160}} />
          <label className="label" style={{margin:0}}>To</label>
          <input className="input" type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} style={{width:160}} />
        </div>
      </div>

      {loading && <div style={{textAlign:"center",padding:40,color:"var(--muted)"}}>Loading…</div>}

      {!loading && Object.keys(grouped).length===0 && (
        <div className="card">
          <div className="empty"><div className="empty-icon">📅</div><div className="empty-title">No shifts in this period</div></div>
        </div>
      )}

      {Object.entries(grouped).sort(([a],[b])=>a.localeCompare(b)).map(([date,shifts])=>(
        <div key={date} style={{marginBottom:16}}>
          <div style={{fontWeight:700,fontSize:13,color:"var(--muted)",textTransform:"uppercase",letterSpacing:".05em",marginBottom:8}}>
            {new Date(date+"T12:00:00").toLocaleDateString([],{weekday:"long",month:"long",day:"numeric"})}
          </div>
          {(shifts as any[]).map((a:any)=>(
            <div key={a.assignment_id} className="card card-body" style={{marginBottom:8,display:"flex",gap:16,alignItems:"center",flexWrap:"wrap"}}>
              <div style={{flex:1}}>
                <div style={{fontWeight:600}}>{a.emp_pos.position.site.site_name}</div>
                <div style={{fontSize:12,color:"var(--muted)"}}>{a.shift.shift_name||"Shift"} • {a.emp_pos.position.positions_name}</div>
                <div style={{fontSize:13,marginTop:4}}>⏱ {fmtTime(a.scheduled_start)} — {fmtTime(a.scheduled_end)}</div>
              </div>
              <div style={{textAlign:"right"}}>
                {a.attendance
                  ? <span className={`badge ${STATUS_BADGE[a.attendance.atten_status]||"muted"}`}>{a.attendance.atten_status}</span>
                  : <span className="badge muted">Pending</span>}
                {a.attendance?.atten_workminutes ? (
                  <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>
                    {Math.floor(a.attendance.atten_workminutes/60)}h {a.attendance.atten_workminutes%60}m worked
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
