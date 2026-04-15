"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { TIMEZONES, COUNTRY_TIMEZONE } from "@/lib/timezones";

const STEPS = ["Company Info", "Location", "Subscription", "Features", "Review & Create"];

const FEATURE_DEFAULTS = [
  { key: "feature_gps", name: "GPS Check-in / Check-out", desc: "Enables GPS coordinate capture and geo-fence validation on employee punch events", recommended: true },
  { key: "feature_multiple_punch", name: "Multiple Punches per Shift", desc: "Allows more than one check-in/check-out cycle within a single shift assignment", recommended: false },
  { key: "feature_overtime", name: "Overtime Tracking", desc: "Enables overtime_minutes calculation in the attendance engine", recommended: true },
  { key: "feature_break", name: "Break Tracking", desc: "Records break_start / break_end events in attendance_logs", recommended: true },
  { key: "feature_face_verify", name: "Face Verification", desc: "Enables employee_photo_verified flow — photo taken at check-in matched against profile photo", recommended: false },
  { key: "feature_payroll_export", name: "Payroll Export", desc: "Unlocks CSV / Excel payroll export in reports module", recommended: false },
  { key: "feature_api", name: "API Access", desc: "Grants the client access to the ShiftTrack REST API with their own API key", recommended: false },
];

type WizardData = {
  // Step 1
  clients_company: string; clients_name: string; clients_email: string;
  clients_mobile: string; clients_tel: string; clients_slogin: string; clients_logo: string;
  servicetype_id: string;
  // Step 2
  country_id: string; city_id: string; clients_address: string; clients_timezone: string;
  // Step 3
  clients_subscription_end_date: string; clients_max_users: number;
  clients_data_delete_after: string; clients_status: string;
  // Step 4
  feature_ids: number[];
};

const EMPTY: WizardData = {
  clients_company:"", clients_name:"", clients_email:"", clients_mobile:"", clients_tel:"",
  clients_slogin:"", clients_logo:"", servicetype_id:"",
  country_id:"", city_id:"", clients_address:"", clients_timezone:"",
  clients_subscription_end_date:"", clients_max_users:10, clients_data_delete_after:"", clients_status:"active",
  feature_ids: [],
};

export default function AddClientWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<WizardData>(EMPTY);
  const [errors, setErrors] = useState<Record<string,string>>({});
  const [servicetypes, setServicetypes] = useState<any[]>([]);
  const [countries, setCountries] = useState<any[]>([]);
  const [allFeatures, setAllFeatures] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/v1/servicetypes").then(r=>r.json()),
      fetch("/api/admin/v1/countries").then(r=>r.json()),
      fetch("/api/admin/v1/features").then(r=>r.json()),
    ]).then(([st, co, fe]) => {
      setServicetypes(st.types || []);
      setCountries(co.countries || []);
      // Pre-select recommended features
      const recommended = fe.features?.filter((f:any) => FEATURE_DEFAULTS.find(fd=>fd.key===f.cfeatures_name)?.recommended).map((f:any)=>f.cfeatures_id) || [];
      setData(d=>({...d, feature_ids: recommended}));
      setAllFeatures(fe.features || []);
    });
  }, []);

  function set(k: keyof WizardData, v: any) {
    setData(d => ({ ...d, [k]: v }));
    if (errors[k]) setErrors(e => { const n={...e}; delete n[k]; return n; });
  }

  // When country changes, filter cities and auto-fill timezone
  function handleCountryChange(cid: string) {
    const country = countries.find((c:any) => String(c.country_id) === cid);
    setCities(country?.cities || []);
    set("country_id", cid);
    set("city_id", "");
    if (country) {
      const tz = COUNTRY_TIMEZONE[country.country_name] || "";
      if (tz) set("clients_timezone", tz);
    }
  }

  // Auto-generate slogin from company name
  function handleCompanyBlur() {
    if (!data.clients_slogin && data.clients_company) {
      set("clients_slogin", data.clients_company.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50));
    }
  }

  // Step validation
  function validateStep(s: number): Record<string,string> {
    const e: Record<string,string> = {};
    if (s === 0) {
      if (!data.clients_company) e.clients_company = "Company name is required.";
      if (!data.clients_name) e.clients_name = "Contact name is required.";
      if (!data.clients_email) e.clients_email = "Enter a valid email address.";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.clients_email)) e.clients_email = "Enter a valid email address.";
      if (!data.clients_mobile || data.clients_mobile.replace(/\D/g,"").length < 7) e.clients_mobile = "Enter a valid mobile number.";
      if (!data.servicetype_id) e.servicetype_id = "Please select a service type.";
      if (data.clients_slogin && !/^[a-z0-9-]*$/.test(data.clients_slogin)) e.clients_slogin = "Subdomain may only contain lowercase letters, numbers, and hyphens.";
    }
    if (s === 1) {
      if (!data.country_id) e.country_id = "Please select a country.";
      if (!data.city_id) e.city_id = "Please select a city.";
      if (!data.clients_address) e.clients_address = "Address is required.";
      if (!data.clients_timezone) e.clients_timezone = "Please select a timezone.";
    }
    if (s === 2) {
      if (!data.clients_subscription_end_date) e.clients_subscription_end_date = "Subscription end date must be in the future.";
      else if (new Date(data.clients_subscription_end_date) <= new Date()) e.clients_subscription_end_date = "Subscription end date must be in the future.";
      if (!data.clients_max_users || data.clients_max_users < 1) e.clients_max_users = "Max users must be at least 1.";
    }
    return e;
  }

  function goNext() {
    const e = validateStep(step);
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setStep(s => s + 1);
  }

  async function handleSubmit() {
    setSubmitting(true); setApiError("");
    try {
      const res = await fetch("/api/admin/v1/clients", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          servicetype_id: Number(data.servicetype_id),
          city_id: Number(data.city_id),
          clients_max_users: Number(data.clients_max_users),
          clients_tel: data.clients_tel || null,
          clients_slogin: data.clients_slogin || null,
          clients_data_delete_after: data.clients_data_delete_after || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) { setApiError(d.error || "Failed to create client."); return; }
      router.push(`/saas/clients/${d.client.clients_id}?created=1`);
    } catch { setApiError("Network error. Please try again."); }
    finally { setSubmitting(false); }
  }

  const selectedCountry = countries.find((c:any) => String(c.country_id) === data.country_id);
  const selectedCity = cities.find((c:any) => String(c.city_id) === data.city_id);

  return (
    <>
      <div className="page-header">
        <button className="btn ghost sm" onClick={()=>router.back()}>← Back</button>
        <h1 className="page-title">Add New Client</h1>
      </div>

      {/* Step indicator */}
      <div style={{display:"flex",alignItems:"center",marginBottom:28}}>
        {STEPS.map((s,i)=>(
          <div key={i} style={{display:"flex",alignItems:"center",flex:i<STEPS.length-1?1:undefined}}>
            <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
              <div style={{
                width:32,height:32,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",
                fontWeight:700,fontSize:13,
                background:i<step?"var(--ok)":i===step?"var(--accent)":"var(--border)",
                color:i<=step?"#fff":"var(--muted)",
                transition:"all .2s",
              }}>
                {i<step?"✓":i+1}
              </div>
              <div style={{fontSize:11,color:i===step?"var(--accent)":i<step?"var(--ok)":"var(--muted)",fontWeight:i===step?700:400,whiteSpace:"nowrap"}}>{s}</div>
            </div>
            {i<STEPS.length-1 && <div style={{flex:1,height:2,background:i<step?"var(--ok)":"var(--border)",margin:"0 8px 16px",transition:"background .2s"}} />}
          </div>
        ))}
      </div>

      <div className="card" style={{maxWidth:720,margin:"0 auto"}}>
        <div className="card-body" style={{padding:28}}>

          {/* STEP 0: Company Info */}
          {step===0 && (
            <>
              <h2 style={{fontSize:16,fontWeight:700,marginBottom:20,paddingBottom:10,borderBottom:"1px solid var(--border)"}}>Company Details</h2>
              <div className="form-row">
                <div className="form-group">
                  <label className="label">Company Name *</label>
                  <input className="input" placeholder="e.g. AlphaGuard Security Ltd." value={data.clients_company}
                    onChange={e=>set("clients_company",e.target.value)} onBlur={handleCompanyBlur} />
                  {errors.clients_company && <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>{errors.clients_company}</div>}
                </div>
                <div className="form-group">
                  <label className="label">Short Login Subdomain</label>
                  <input className="input" placeholder="e.g. alphaguard" value={data.clients_slogin}
                    onChange={e=>set("clients_slogin",e.target.value.toLowerCase())} />
                  {errors.clients_slogin && <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>{errors.clients_slogin}</div>}
                  {data.clients_slogin && !errors.clients_slogin && <div style={{fontSize:11,color:"var(--muted)",marginTop:3}}>{data.clients_slogin}.shifttrack.io</div>}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="label">Service Type *</label>
                  <select className="select" value={data.servicetype_id} onChange={e=>set("servicetype_id",e.target.value)}>
                    <option value="">Select service type…</option>
                    {servicetypes.map((s:any)=><option key={s.servicetype_id} value={s.servicetype_id}>{s.servicetype_name}</option>)}
                  </select>
                  {errors.servicetype_id && <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>{errors.servicetype_id}</div>}
                </div>
                <div className="form-group">
                  <label className="label">Company Logo</label>
                  <input className="input" type="url" placeholder="https://… or upload URL" value={data.clients_logo} onChange={e=>set("clients_logo",e.target.value)} />
                  <div style={{fontSize:11,color:"var(--muted)",marginTop:3}}>PNG or JPG, max 2 MB</div>
                </div>
              </div>
              <h2 style={{fontSize:16,fontWeight:700,margin:"20px 0 16px",paddingTop:16,borderTop:"1px solid var(--border)"}}>Primary Contact</h2>
              <div className="form-row">
                <div className="form-group">
                  <label className="label">Contact Full Name *</label>
                  <input className="input" placeholder="e.g. Khalid Al-Harbi" value={data.clients_name} onChange={e=>set("clients_name",e.target.value)} />
                  {errors.clients_name && <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>{errors.clients_name}</div>}
                </div>
                <div className="form-group">
                  <label className="label">Email Address *</label>
                  <input className="input" type="email" placeholder="e.g. khalid@company.com" value={data.clients_email} onChange={e=>set("clients_email",e.target.value)} />
                  {errors.clients_email && <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>{errors.clients_email}</div>}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="label">Mobile Number *</label>
                  <input className="input" type="tel" placeholder="+971 50 123 4567" value={data.clients_mobile} onChange={e=>set("clients_mobile",e.target.value)} />
                  {errors.clients_mobile && <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>{errors.clients_mobile}</div>}
                </div>
                <div className="form-group">
                  <label className="label">Office / Main Tel</label>
                  <input className="input" type="tel" placeholder="+971 4 123 4567" value={data.clients_tel} onChange={e=>set("clients_tel",e.target.value)} />
                </div>
              </div>
            </>
          )}

          {/* STEP 1: Location */}
          {step===1 && (
            <>
              <h2 style={{fontSize:16,fontWeight:700,marginBottom:20,paddingBottom:10,borderBottom:"1px solid var(--border)"}}>Location</h2>
              <div className="form-row">
                <div className="form-group">
                  <label className="label">Country *</label>
                  <select className="select" value={data.country_id} onChange={e=>handleCountryChange(e.target.value)}>
                    <option value="">Select country…</option>
                    {countries.map((c:any)=><option key={c.country_id} value={c.country_id}>{c.country_name}</option>)}
                  </select>
                  {errors.country_id && <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>{errors.country_id}</div>}
                </div>
                <div className="form-group">
                  <label className="label">City *</label>
                  <select className="select" value={data.city_id} onChange={e=>set("city_id",e.target.value)} disabled={!data.country_id}>
                    <option value="">Select city…</option>
                    {cities.map((c:any)=><option key={c.city_id} value={c.city_id}>{c.city_name}</option>)}
                  </select>
                  {errors.city_id && <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>{errors.city_id}</div>}
                </div>
              </div>
              <div className="form-group">
                <label className="label">Full Address *</label>
                <textarea className="textarea" rows={3} placeholder="Street, building, floor…" value={data.clients_address} onChange={e=>set("clients_address",e.target.value)} />
                {errors.clients_address && <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>{errors.clients_address}</div>}
              </div>
              <div className="form-group">
                <label className="label">Timezone *</label>
                <select className="select" value={data.clients_timezone} onChange={e=>set("clients_timezone",e.target.value)}>
                  <option value="">Select timezone…</option>
                  {TIMEZONES.map(tz=><option key={tz.value} value={tz.value}>{tz.label}</option>)}
                </select>
                {errors.clients_timezone && <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>{errors.clients_timezone}</div>}
                {data.clients_timezone && <div style={{fontSize:11,color:"var(--muted)",marginTop:3}}>Current time: {new Date().toLocaleTimeString("en-US",{timeZone:data.clients_timezone,hour:"2-digit",minute:"2-digit"})}</div>}
              </div>
            </>
          )}

          {/* STEP 2: Subscription */}
          {step===2 && (
            <>
              <h2 style={{fontSize:16,fontWeight:700,marginBottom:20,paddingBottom:10,borderBottom:"1px solid var(--border)"}}>Subscription Details</h2>
              <div style={{background:"#f0f9ff",border:"1px solid #bae6fd",borderRadius:8,padding:"10px 14px",marginBottom:18,fontSize:13,color:"#0369a1"}}>
                💡 Max Users is a hard cap enforced by the API when the client's admin tries to create employee accounts.
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="label">Subscription End Date *</label>
                  <input className="input" type="date" value={data.clients_subscription_end_date} onChange={e=>set("clients_subscription_end_date",e.target.value)} min={new Date().toISOString().split("T")[0]} />
                  {errors.clients_subscription_end_date && <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>{errors.clients_subscription_end_date}</div>}
                </div>
                <div className="form-group">
                  <label className="label">Max Users *</label>
                  <input className="input" type="number" min={1} value={data.clients_max_users} onChange={e=>set("clients_max_users",Number(e.target.value))} />
                  {errors.clients_max_users && <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>{errors.clients_max_users}</div>}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="label">Data Delete After</label>
                  <input className="input" type="date" value={data.clients_data_delete_after} onChange={e=>set("clients_data_delete_after",e.target.value)} />
                  <div style={{fontSize:11,color:"var(--muted)",marginTop:3}}>Optional. Leave blank to retain data indefinitely.</div>
                </div>
                <div className="form-group">
                  <label className="label">Initial Status</label>
                  <select className="select" value={data.clients_status} onChange={e=>set("clients_status",e.target.value)}>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {/* STEP 3: Features */}
          {step===3 && (
            <>
              <h2 style={{fontSize:16,fontWeight:700,marginBottom:6,paddingBottom:10,borderBottom:"1px solid var(--border)"}}>Feature Flags</h2>
              <p style={{color:"var(--muted)",fontSize:13,marginBottom:18}}>Select which product features to enable for this client. Features can be changed at any time after account creation.</p>
              <div style={{display:"grid",gap:10}}>
                {allFeatures.map((f:any) => {
                  const meta = FEATURE_DEFAULTS.find(fd=>fd.key===f.cfeatures_name);
                  const enabled = data.feature_ids.includes(f.cfeatures_id);
                  return (
                    <div key={f.cfeatures_id} style={{
                      display:"flex",gap:14,padding:"14px 16px",border:`1px solid ${enabled?"var(--accent)":"var(--border)"}`,
                      borderRadius:10,cursor:"pointer",background:enabled?"var(--accent-weak)":"#fff",transition:"all .15s"
                    }} onClick={()=>set("feature_ids", enabled ? data.feature_ids.filter(id=>id!==f.cfeatures_id) : [...data.feature_ids,f.cfeatures_id])}>
                      <div style={{
                        width:22,height:22,borderRadius:6,border:`2px solid ${enabled?"var(--accent)":"var(--border)"}`,
                        background:enabled?"var(--accent)":"#fff",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginTop:2
                      }}>
                        {enabled && <span style={{color:"#fff",fontSize:14}}>✓</span>}
                      </div>
                      <div style={{flex:1}}>
                        <div style={{fontWeight:600,fontSize:14,color:enabled?"var(--accent)":"var(--ink)"}}>
                          {f.cfeatures_name}
                          {meta?.recommended && <span style={{marginLeft:8,fontSize:10,background:"#dcfce7",color:"#15803d",padding:"2px 6px",borderRadius:4,fontWeight:700}}>RECOMMENDED</span>}
                        </div>
                        <div style={{fontSize:12,color:"var(--muted)",marginTop:3}}>{meta?.desc || ""}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* STEP 4: Review */}
          {step===4 && (
            <>
              <h2 style={{fontSize:16,fontWeight:700,marginBottom:20,paddingBottom:10,borderBottom:"1px solid var(--border)"}}>Review & Create</h2>
              {apiError && <div className="notice bad" style={{marginBottom:16}}>{apiError}</div>}
              {[
                { label:"Company", fields:[
                  ["Company Name", data.clients_company],
                  ["Subdomain", data.clients_slogin ? `${data.clients_slogin}.shifttrack.io` : "Auto-generated"],
                  ["Service Type", servicetypes.find(s=>String(s.servicetype_id)===data.servicetype_id)?.servicetype_name || "—"],
                ], step:0 },
                { label:"Contact", fields:[
                  ["Name", data.clients_name],
                  ["Email", data.clients_email],
                  ["Mobile", data.clients_mobile],
                  ...(data.clients_tel ? [["Tel", data.clients_tel]] as any : []),
                ], step:0 },
                { label:"Location", fields:[
                  ["Country", selectedCountry?.country_name || "—"],
                  ["City", selectedCity?.city_name || "—"],
                  ["Address", data.clients_address],
                  ["Timezone", data.clients_timezone],
                ], step:1 },
                { label:"Subscription", fields:[
                  ["End Date", data.clients_subscription_end_date],
                  ["Max Users", String(data.clients_max_users)],
                  ["Status", data.clients_status],
                  ...(data.clients_data_delete_after ? [["Data Delete", data.clients_data_delete_after]] as any : []),
                ], step:2 },
                { label:"Features", fields:[
                  ["Enabled", allFeatures.filter(f=>data.feature_ids.includes(f.cfeatures_id)).map((f:any)=>f.cfeatures_name).join(", ") || "None"],
                ], step:3 },
              ].map(section => (
                <div key={section.label} style={{marginBottom:12,border:"1px solid var(--border)",borderRadius:10,overflow:"hidden"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 14px",background:"var(--bg)"}}>
                    <strong style={{fontSize:13}}>{section.label}</strong>
                    <button className="btn ghost sm" onClick={()=>setStep(section.step)}>Edit →</button>
                  </div>
                  <div style={{padding:"10px 14px",display:"grid",gap:4}}>
                    {section.fields.map(([k,v]:any) => (
                      <div key={k} style={{display:"flex",gap:12,fontSize:13}}>
                        <span style={{color:"var(--muted)",minWidth:110}}>{k}:</span>
                        <span style={{fontWeight:500}}>{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </>
          )}

        </div>

        {/* Navigation footer */}
        <div style={{padding:"16px 28px",borderTop:"1px solid var(--border)",display:"flex",justifyContent:"space-between"}}>
          {step>0 ? <button className="btn" onClick={()=>setStep(s=>s-1)}>← Back</button> : <div/>}
          {step<4
            ? <button className="btn primary" onClick={goNext}>Next →</button>
            : <button className="btn primary" disabled={submitting} onClick={handleSubmit}>{submitting?"Creating…":"✓ Create Client"}</button>
          }
        </div>
      </div>
    </>
  );
}
