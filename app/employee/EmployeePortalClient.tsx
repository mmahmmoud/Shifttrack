"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

function fmtTime(dt:any){ if(!dt) return "—"; return new Date(dt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}); }
function fmtDate(dt:any){ if(!dt) return "—"; return new Date(dt).toLocaleDateString([],{weekday:"long",month:"long",day:"numeric"}); }

type Pos = {site:{site_name:string;site_lat:any;site_long:any;site_radius:any}};
type EmpData = { employee_fname:string; employee_lname:string; employee_phone:string; positions:{emppos_id:number;position:Pos}[] };

function getPosition(): Promise<{lat:number;lng:number;accuracy:number}> {
  return new Promise((res,rej) => {
    if(!navigator.geolocation) return rej(new Error("Geolocation not supported"));
    navigator.geolocation.getCurrentPosition(
      p => res({lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy}),
      e => rej(e),
      {enableHighAccuracy:true,timeout:15000}
    );
  });
}

export default function EmployeePortalClient() {
  const [emp, setEmp] = useState<EmpData|null>(null);
  const [todayAssignments, setTodayAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{type:"ok"|"bad"|"info",text:string}|null>(null);
  const [activeAtteId, setActiveAtteId] = useState<number|null>(null);

  async function loadProfile() {
    const res = await fetch("/api/employee/profile");
    const d = await res.json();
    if(!d.error) setEmp(d.employee);
  }

  async function loadSchedule() {
    const today = new Date().toISOString().split("T")[0];
    const res = await fetch(`/api/employee/schedule?from=${today}&to=${today}`);
    const d = await res.json();
    if(!d.error){
      setTodayAssignments(d.assignments||[]);
      // Find open check-in
      const open = (d.assignments||[]).find((a:any) => a.attendance && a.attendance.atte_checkinAt && !a.attendance.atte_checkoutAt);
      if(open) setActiveAtteId(open.attendance.atte_id);
    }
  }

  useEffect(()=>{ loadProfile(); loadSchedule(); },[]);

  async function checkIn(assignment_id:number) {
    setLoading(true); setMsg(null);
    try {
      const pos = await getPosition();
      const res = await fetch("/api/employee/checkin",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({assignment_id,...pos}),
      });
      const d=await res.json();
      if(!res.ok) throw new Error(d.error||"Check-in failed");
      const outside = d.geofence?.outside;
      setMsg({type:outside?"info":"ok",text:`✅ Checked in${outside?" (outside site area)":""}`});
      setActiveAtteId(d.attendance.atte_id);
      loadSchedule();
    } catch(e:any){ setMsg({type:"bad",text:e.message||"Error"}); }
    finally{ setLoading(false); }
  }

  async function checkOut(atte_id:number) {
    setLoading(true); setMsg(null);
    try {
      const pos = await getPosition();
      const res = await fetch("/api/employee/checkout",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({atte_id,...pos}),
      });
      const d=await res.json();
      if(!res.ok) throw new Error(d.error||"Check-out failed");
      const mins=d.attendance?.atten_workminutes||0;
      const outside=d.geofence?.outside;
      setMsg({type:"ok",text:`✅ Checked out. Worked ${Math.floor(mins/60)}h ${mins%60}m${outside?" (outside area)":""}`});
      setActiveAtteId(null);
      loadSchedule();
    } catch(e:any){ setMsg({type:"bad",text:e.message||"Error"}); }
    finally{ setLoading(false); }
  }

  const today = fmtDate(new Date().toISOString());

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome{emp ? `, ${emp.employee_fname}` : ""}!</h1>
          <div style={{color:"var(--muted)",fontSize:13}}>{today}</div>
        </div>
        <div className="page-actions">
          <Link href="/employee/schedule" className="btn">View Full Schedule</Link>
        </div>
      </div>

      {msg && (
        <div className={`notice ${msg.type}`} style={{marginBottom:16}}>
          {msg.text}
          <button className="btn sm ghost" style={{marginLeft:12}} onClick={()=>setMsg(null)}>✕</button>
        </div>
      )}

      {/* Today's shifts */}
      <div className="card" style={{marginBottom:16}}>
        <div className="card-header"><span className="card-title">Today's Shifts</span></div>
        {todayAssignments.length===0 && (
          <div className="empty" style={{padding:32}}>
            <div className="empty-icon">📅</div>
            <div className="empty-title">No shifts scheduled today</div>
          </div>
        )}
        {todayAssignments.map((a:any)=>{
          const att = a.attendance;
          const isCheckedIn = att?.atte_checkinAt && !att?.atte_checkoutAt;
          const isComplete = att?.atte_checkoutAt;

          return (
            <div key={a.assignment_id} style={{padding:20,borderBottom:"1px solid var(--border)"}}>
              <div style={{display:"flex",alignItems:"flex-start",gap:16,flexWrap:"wrap"}}>
                <div style={{flex:1}}>
                  <div style={{fontWeight:700,fontSize:15}}>{a.emp_pos.position.site.site_name}</div>
                  <div style={{color:"var(--muted)",fontSize:13}}>{a.emp_pos.position.positions_name} • {a.shift.shift_name||"Shift"}</div>
                  <div style={{marginTop:6,fontSize:13}}>
                    🕐 Scheduled: <strong>{fmtTime(a.scheduled_start)}</strong> — <strong>{fmtTime(a.scheduled_end)}</strong>
                  </div>
                  {att?.atte_checkinAt && (
                    <div style={{fontSize:12,color:"var(--muted)",marginTop:4}}>
                      Check-in: {fmtTime(att.atte_checkinAt)}
                      {att.atte_checkoutAt && ` • Check-out: ${fmtTime(att.atte_checkoutAt)}`}
                      {att.atten_workminutes ? ` • ${Math.floor(att.atten_workminutes/60)}h ${att.atten_workminutes%60}m worked` : ""}
                    </div>
                  )}
                </div>

                <div style={{display:"flex",gap:8,alignItems:"center"}}>
                  {isComplete && <span className="badge ok">✓ Complete</span>}
                  {!isComplete && !isCheckedIn && !activeAtteId && (
                    <button className="btn primary" disabled={loading} onClick={()=>checkIn(a.assignment_id)}>
                      {loading?"…":"📍 Check In"}
                    </button>
                  )}
                  {isCheckedIn && (
                    <button className="btn" style={{borderColor:"var(--ok)",color:"var(--ok)"}} disabled={loading} onClick={()=>checkOut(att.atte_id)}>
                      {loading?"…":"🏁 Check Out"}
                    </button>
                  )}
                  {!isComplete && !isCheckedIn && activeAtteId && (
                    <span className="badge warn">Another shift active</span>
                  )}
                </div>
              </div>

              {att?.atten_late_minutes > 0 && (
                <div style={{marginTop:8,fontSize:12,color:"var(--bad)"}}>⚠ Late by {att.atten_late_minutes} minutes</div>
              )}
              {att?.atten_checkinOutside && (
                <div style={{marginTop:4,fontSize:12,color:"var(--warn)"}}>📍 Checked in outside site area</div>
              )}
            </div>
          );
        })}
      </div>

      {emp && (
        <div className="card card-body">
          <div className="card-title" style={{marginBottom:12}}>My Positions</div>
          {emp.positions.length===0 && <div style={{color:"var(--muted)",fontSize:13}}>No positions assigned yet.</div>}
          {emp.positions.map((p:any)=>(
            <div key={p.emppos_id} style={{display:"flex",gap:12,alignItems:"center",padding:"8px 0",borderBottom:"1px solid var(--border)"}}>
              <div style={{fontSize:20}}>📍</div>
              <div>
                <div style={{fontWeight:600}}>{p.position.positions_name}</div>
                <div style={{fontSize:12,color:"var(--muted)"}}>{p.position.site.site_name}</div>
              </div>
              <div style={{marginLeft:"auto",fontSize:12,color:"var(--muted)"}}>
                Radius: {p.position.site.site_radius ? `${p.position.site.site_radius}m` : "—"}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
