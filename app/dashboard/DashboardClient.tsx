"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useT } from "@/lib/i18n/context";

const STATUS_BADGE: Record<string,string> = { present:"ok", absent:"bad", incomplete:"warn" };

export default function DashboardClient() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const { t } = useT();

  useEffect(() => {
    fetch("/api/client/dashboard").then(r=>r.json()).then(d => {
      if (d.error) setError(d.error); else setData(d);
    }).catch(()=>setError(t("failedToLoad")));
  },[]);

  function fmtTime(dt?: string) {
    if (!dt) return "—";
    return new Date(dt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
  }

  if (error) return <div className="notice bad">{error}</div>;
  if (!data) return <div style={{color:"var(--muted)",padding:40,textAlign:"center"}}>{t("loading")}</div>;

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">{t("dashboard")}</h1>
        <div className="page-actions">
          <Link href="/attendance" className="btn">{t("viewAttendance")}</Link>
          <Link href="/schedule" className="btn primary">{t("manageSchedule")}</Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><div className="stat-label">{t("totalEmployees")}</div><div className="stat-value">{data.totalEmployees}</div></div>
        <div className="stat-card"><div className="stat-label">{t("activeSites")}</div><div className="stat-value">{data.activeSites}</div></div>
        <div className="stat-card"><div className="stat-label">{t("todayShiftsLabel")}</div><div className="stat-value">{data.todayAssignments}</div></div>
        <div className="stat-card"><div className="stat-label">{t("presentToday")}</div><div className="stat-value" style={{color:"var(--ok)"}}>{data.todayPresent}</div></div>
        <div className="stat-card"><div className="stat-label">{t("absentToday")}</div><div className="stat-value" style={{color:"var(--bad)"}}>{data.todayAbsent}</div></div>
        <div className="stat-card"><div className="stat-label">{t("incomplete")}</div><div className="stat-value" style={{color:"var(--warn)"}}>{data.todayIncomplete}</div></div>
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">{t("recentAttendance")}</span></div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t("employee")}</th><th>{t("site")}</th><th>{t("shift")}</th>
                <th>{t("checkInTime")}</th><th>{t("checkOutTime")}</th>
                <th>{t("workHours")}</th><th>{t("status")}</th>
              </tr>
            </thead>
            <tbody>
              {data.recentAttendance.length === 0 && (
                <tr><td colSpan={7} style={{textAlign:"center",padding:32,color:"var(--muted)"}}>{t("noAttendanceYet")}</td></tr>
              )}
              {data.recentAttendance.map((a:any) => (
                <tr key={a.atte_id}>
                  <td><strong>{a.assignment.emp_pos.employee.employee_fname} {a.assignment.emp_pos.employee.employee_lname}</strong></td>
                  <td>{a.assignment.emp_pos.position.site.site_name}</td>
                  <td style={{color:"var(--muted)",fontSize:12}}>{a.assignment.shift.shift_name||t("shift")}</td>
                  <td>{fmtTime(a.atte_checkinAt)}</td>
                  <td>{fmtTime(a.atte_checkoutAt)}</td>
                  <td>{a.atten_workminutes ? `${Math.floor(a.atten_workminutes/60)}h ${a.atten_workminutes%60}m` : "—"}</td>
                  <td><span className={`badge ${STATUS_BADGE[a.atten_status]||"muted"}`}>{a.atten_status ? t(a.atten_status as any) : "—"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
