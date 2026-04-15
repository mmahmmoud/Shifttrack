"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TIMEZONES, COUNTRY_TIMEZONE } from "@/lib/timezones";

export default function EditClientClient({ clientId }: { clientId: string }) {
  const router = useRouter();
  const [original, setOriginal] = useState<any>(null);
  const [form, setForm] = useState<any>(null);
  const [countries, setCountries] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [servicetypes, setServicetypes] = useState<any[]>([]);
  const [errors, setErrors] = useState<Record<string,string>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{type:"ok"|"bad",text:string}|null>(null);

  useEffect(() => {
    Promise.all([
      fetch(`/api/admin/v1/clients/${clientId}`).then(r=>r.json()),
      fetch("/api/admin/v1/servicetypes").then(r=>r.json()),
      fetch("/api/admin/v1/countries").then(r=>r.json()),
    ]).then(([c, st, co]) => {
      if (c.error) return;
      const client = c.client;
      setOriginal(client);
      setServicetypes(st.types || []);
      setCountries(co.countries || []);
      // Find current country
      const countryId = client.city?.country?.country_id;
      if (countryId) {
        const country = co.countries.find((x:any)=>x.country_id===countryId);
        setCities(country?.cities || []);
      }
      setForm({
        clients_company: client.clients_company,
        clients_name: client.clients_name,
        clients_email: client.clients_email,
        clients_mobile: client.clients_mobile,
        clients_tel: client.clients_tel || "",
        clients_address: client.clients_address,
        clients_slogin: client.clients_slogin || "",
        clients_logo: client.clients_logo || "",
        servicetype_id: String(client.servicetype_id),
        country_id: String(countryId || ""),
        city_id: String(client.city_id),
        clients_timezone: client.clients_timezone,
        clients_max_users: client.clients_max_users,
        clients_subscription_end_date: client.clients_subscription_end_date ? new Date(client.clients_subscription_end_date).toISOString().split("T")[0] : "",
        clients_data_delete_after: client.clients_data_delete_after ? new Date(client.clients_data_delete_after).toISOString().split("T")[0] : "",
      });
    });
  }, [clientId]);

  function f(k: string, v: any) {
    setForm((p:any) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors(e => { const n={...e}; delete n[k]; return n; });
  }

  function handleCountryChange(cid: string) {
    const country = countries.find((c:any)=>String(c.country_id)===cid);
    setCities(country?.cities || []);
    f("country_id", cid); f("city_id", "");
    if (country) {
      const tz = COUNTRY_TIMEZONE[country.country_name];
      if (tz) f("clients_timezone", tz);
    }
  }

  function validate(): Record<string,string> {
    const e: Record<string,string> = {};
    if (!form.clients_company) e.clients_company = "Company name is required.";
    if (!form.clients_name) e.clients_name = "Contact name is required.";
    if (!form.clients_email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.clients_email)) e.clients_email = "Enter a valid email address.";
    if (!form.clients_mobile || form.clients_mobile.replace(/\D/g,"").length < 7) e.clients_mobile = "Enter a valid mobile number.";
    if (!form.servicetype_id) e.servicetype_id = "Please select a service type.";
    if (!form.city_id) e.city_id = "Please select a city.";
    if (!form.clients_address) e.clients_address = "Address is required.";
    if (!form.clients_timezone) e.clients_timezone = "Please select a timezone.";
    if (!form.clients_subscription_end_date) e.clients_subscription_end_date = "Required.";
    if (form.clients_max_users < 1) e.clients_max_users = "Max users must be at least 1.";
    if (form.clients_slogin && !/^[a-z0-9-]*$/.test(form.clients_slogin)) e.clients_slogin = "Subdomain may only contain lowercase letters, numbers, and hyphens.";
    return e;
  }

  async function save() {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true); setMsg(null);
    const res = await fetch(`/api/admin/v1/clients/${clientId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        servicetype_id: Number(form.servicetype_id),
        city_id: Number(form.city_id),
        clients_max_users: Number(form.clients_max_users),
        clients_tel: form.clients_tel || null,
        clients_slogin: form.clients_slogin || null,
        clients_data_delete_after: form.clients_data_delete_after || null,
      }),
    });
    const d = await res.json();
    setSaving(false);
    if (res.ok) {
      setMsg({type:"ok",text:"Changes saved successfully."});
      router.push(`/saas/clients/${clientId}`);
    } else setMsg({ type:"bad", text: d.error || "Save failed." });
  }

  if (!form) return <div style={{textAlign:"center",padding:60,color:"var(--muted)"}}>Loading…</div>;

  const inputProps = (k: string) => ({
    className:"input" as const,
    value: form[k],
    onChange: (e:any) => f(k, e.target.value),
  });

  function ErrMsg({ k }: { k: string }) {
    return errors[k] ? <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>{errors[k]}</div> : null;
  }

  const activeUsers = original?._count?.user_accounts || 0;

  return (
    <>
      <div className="page-header">
        <Link href={`/saas/clients/${clientId}`} className="btn ghost sm">← Back to Client</Link>
        <h1 className="page-title">Edit Client — {original?.clients_company}</h1>
      </div>

      {msg && <div className={`notice ${msg.type}`} style={{marginBottom:16}}>{msg.text}</div>}

      <div style={{maxWidth:720,display:"grid",gap:16}}>

        {/* Company Details */}
        <div className="card card-body">
          <h3 style={{fontSize:14,fontWeight:700,marginBottom:16,paddingBottom:10,borderBottom:"1px solid var(--border)"}}>Company Details</h3>
          <div className="form-row">
            <div className="form-group"><label className="label">Company Name *</label><input {...inputProps("clients_company")} /><ErrMsg k="clients_company"/></div>
            <div className="form-group">
              <label className="label">Short Login Subdomain</label>
              <input className="input" value={form.clients_slogin} onChange={e=>f("clients_slogin",e.target.value.toLowerCase())} placeholder="e.g. alphaguard" />
              {form.clients_slogin && form.clients_slogin!==original?.clients_slogin && <div style={{fontSize:11,color:"var(--warn)",marginTop:3}}>⚠ Changing this invalidates existing bookmarks</div>}
              <ErrMsg k="clients_slogin"/>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="label">Service Type *</label>
              <select className="select" value={form.servicetype_id} onChange={e=>f("servicetype_id",e.target.value)}>
                <option value="">Select…</option>
                {servicetypes.map((s:any)=><option key={s.servicetype_id} value={s.servicetype_id}>{s.servicetype_name}</option>)}
              </select>
              <ErrMsg k="servicetype_id"/>
            </div>
            <div className="form-group"><label className="label">Company Logo URL</label><input className="input" value={form.clients_logo} onChange={e=>f("clients_logo",e.target.value)} placeholder="https://…" /></div>
          </div>
        </div>

        {/* Contact */}
        <div className="card card-body">
          <h3 style={{fontSize:14,fontWeight:700,marginBottom:16,paddingBottom:10,borderBottom:"1px solid var(--border)"}}>Contact</h3>
          <div className="form-row">
            <div className="form-group"><label className="label">Contact Full Name *</label><input {...inputProps("clients_name")}/><ErrMsg k="clients_name"/></div>
            <div className="form-group"><label className="label">Email Address *</label><input className="input" type="email" value={form.clients_email} onChange={e=>f("clients_email",e.target.value)}/><ErrMsg k="clients_email"/></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="label">Mobile Number *</label><input className="input" type="tel" value={form.clients_mobile} onChange={e=>f("clients_mobile",e.target.value)}/><ErrMsg k="clients_mobile"/></div>
            <div className="form-group"><label className="label">Office Tel</label><input className="input" type="tel" value={form.clients_tel} onChange={e=>f("clients_tel",e.target.value)}/></div>
          </div>
        </div>

        {/* Location */}
        <div className="card card-body">
          <h3 style={{fontSize:14,fontWeight:700,marginBottom:16,paddingBottom:10,borderBottom:"1px solid var(--border)"}}>Location</h3>
          <div className="form-row">
            <div className="form-group">
              <label className="label">Country *</label>
              <select className="select" value={form.country_id} onChange={e=>handleCountryChange(e.target.value)}>
                <option value="">Select country…</option>
                {countries.map((c:any)=><option key={c.country_id} value={c.country_id}>{c.country_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="label">City *</label>
              <select className="select" value={form.city_id} onChange={e=>f("city_id",e.target.value)} disabled={!form.country_id}>
                <option value="">Select city…</option>
                {cities.map((c:any)=><option key={c.city_id} value={c.city_id}>{c.city_name}</option>)}
              </select>
              <ErrMsg k="city_id"/>
            </div>
          </div>
          <div className="form-group"><label className="label">Address *</label><textarea className="textarea" rows={3} value={form.clients_address} onChange={e=>f("clients_address",e.target.value)}/><ErrMsg k="clients_address"/></div>
          <div className="form-group">
            <label className="label">Timezone *</label>
            <select className="select" value={form.clients_timezone} onChange={e=>f("clients_timezone",e.target.value)}>
              <option value="">Select…</option>
              {TIMEZONES.map(tz=><option key={tz.value} value={tz.value}>{tz.label}</option>)}
            </select>
            <ErrMsg k="clients_timezone"/>
          </div>
        </div>

        {/* Subscription */}
        <div className="card card-body">
          <h3 style={{fontSize:14,fontWeight:700,marginBottom:16,paddingBottom:10,borderBottom:"1px solid var(--border)"}}>Subscription</h3>
          <div className="form-row">
            <div className="form-group"><label className="label">Subscription End Date *</label><input className="input" type="date" value={form.clients_subscription_end_date} onChange={e=>f("clients_subscription_end_date",e.target.value)}/><ErrMsg k="clients_subscription_end_date"/></div>
            <div className="form-group">
              <label className="label">Max Users *</label>
              <input className="input" type="number" min={activeUsers||1} value={form.clients_max_users} onChange={e=>f("clients_max_users",Number(e.target.value))}/>
              <div style={{fontSize:11,color:"var(--muted)",marginTop:3}}>Current active accounts: {activeUsers}</div>
              {form.clients_max_users < activeUsers && <div style={{color:"var(--bad)",fontSize:12,marginTop:4}}>Cannot reduce below current active users ({activeUsers}). Suspend some accounts first.</div>}
              <ErrMsg k="clients_max_users"/>
            </div>
          </div>
          <div className="form-group"><label className="label">Data Delete After</label><input className="input" type="date" value={form.clients_data_delete_after} onChange={e=>f("clients_data_delete_after",e.target.value)}/><div style={{fontSize:11,color:"var(--muted)",marginTop:3}}>Optional. Leave blank to retain indefinitely.</div></div>
        </div>

        {/* Action buttons */}
        <div style={{display:"flex",gap:10,justifyContent:"flex-end",paddingBottom:24}}>
          <Link href={`/saas/clients/${clientId}`} className="btn">Cancel</Link>
          <button className="btn" onClick={()=>router.refresh()}>Reset to Saved</button>
          <button className="btn primary" disabled={saving||form.clients_max_users<activeUsers} onClick={save}>{saving?"Saving…":"✓ Save Changes"}</button>
        </div>
      </div>
    </>
  );
}
