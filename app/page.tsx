"use client";
import Link from "next/link";
import { useT } from "@/lib/i18n/context";
import LangSwitcher from "@/components/LangSwitcher";
import type { Lang } from "@/lib/i18n/translations";

const CONTENT: Record<Lang, {
  nav: { login: string; getStarted: string };
  hero: { title1: string; titleAccent: string; title2: string; sub: string; cta1: string; cta2: string };
  stats: { value: string; label: string }[];
  featuresTitle: string; featuresSub: string;
  features: { icon: string; title: string; desc: string }[];
  howTitle: string; howSub: string;
  steps: { title: string; desc: string }[];
  pricingTitle: string; pricingSub: string;
  plans: { name: string; badge?: string; price: string; period: string; desc: string; features: string[]; cta: string; featured?: boolean }[];
  ctaTitle: string; ctaSub: string; ctaBtn: string;
  footerTagline: string;
  footerCols: { title: string; links: { label: string; href: string }[] }[];
  copyright: string;
}> = {
  en: {
    nav: { login: "Sign In", getStarted: "Get Started Free" },
    hero: {
      title1: "Manage Your Workforce",
      titleAccent: "Smarter",
      title2: "— Not Harder",
      sub: "ShifTrack is the all-in-one platform for service companies to schedule shifts, track GPS attendance, and manage payroll — all in real time.",
      cta1: "Start Free Trial",
      cta2: "Watch Demo",
    },
    stats: [
      { value: "10,000+", label: "Active Employees" },
      { value: "500+", label: "Companies" },
      { value: "99.9%", label: "Uptime" },
      { value: "4.9★", label: "Rating" },
    ],
    featuresTitle: "Everything Your Team Needs",
    featuresSub: "From scheduling to payroll, ShifTrack covers every step of workforce management.",
    features: [
      { icon: "📍", title: "GPS Attendance", desc: "Employees clock in and out with GPS verification. Know exactly who is on-site, in real time, with geofence alerts for out-of-area punches." },
      { icon: "📅", title: "Smart Scheduling", desc: "Build shift templates, drag-and-drop assignments, and bulk-schedule entire teams in minutes. No more spreadsheets." },
      { icon: "📊", title: "Attendance Reports", desc: "Automated reports for total hours, overtime, late arrivals, and absences — filterable by employee, site, or date range." },
      { icon: "⚙️", title: "Policy Engine", desc: "Set grace periods, overtime rules, break handling, and missing-punch policies per client. The system applies them automatically." },
      { icon: "🔒", title: "Role-Based Access", desc: "Granular permissions for admin, manager, and supervisor roles. Each user sees only what they need." },
      { icon: "🏢", title: "Multi-Site Management", desc: "Manage unlimited sites and positions per client. Assign employees across multiple locations with ease." },
      { icon: "📱", title: "Mobile-First Employee App", desc: "Employees check in from their phone, view schedules, and review their own attendance history — no app install required." },
      { icon: "🔔", title: "Automated Alerts", desc: "Instant notifications for missing punch-ins, late arrivals, and schedule changes. Keep managers in the loop without manual chasing." },
      { icon: "📤", title: "CSV Export", desc: "Export any attendance or report to CSV for payroll processing in seconds. Works with any payroll system." },
    ],
    howTitle: "Up and Running in Minutes",
    howSub: "ShifTrack is designed to be deployed fast. No complex setup, no long onboarding.",
    steps: [
      { title: "Create Your Account", desc: "Sign up and set up your company profile, sites, and positions in minutes." },
      { title: "Add Your Employees", desc: "Import or manually add employees. Each gets a secure login for the employee portal." },
      { title: "Build Your Schedule", desc: "Create shift templates and assign them to employees. Bulk scheduling takes seconds." },
      { title: "Track in Real Time", desc: "Employees clock in via GPS. You see live attendance on your dashboard instantly." },
    ],
    pricingTitle: "Simple, Transparent Pricing",
    pricingSub: "No hidden fees. Cancel any time.",
    plans: [
      {
        name: "Starter",
        price: "$29",
        period: "/month",
        desc: "Perfect for small teams getting started.",
        features: ["Up to 25 employees", "1 site", "GPS attendance", "Basic reports", "Email support"],
        cta: "Start Free Trial",
      },
      {
        name: "Professional",
        badge: "Most Popular",
        price: "$79",
        period: "/month",
        desc: "For growing companies managing multiple sites.",
        features: ["Up to 100 employees", "Unlimited sites", "GPS + geofence", "Advanced reports", "Policy engine", "CSV export", "Priority support"],
        cta: "Start Free Trial",
        featured: true,
      },
      {
        name: "Enterprise",
        price: "Custom",
        period: "",
        desc: "For large organisations with custom needs.",
        features: ["Unlimited employees", "Unlimited sites", "All features", "Custom integrations", "SLA guarantee", "Dedicated support"],
        cta: "Contact Sales",
      },
    ],
    ctaTitle: "Ready to Take Control of Your Workforce?",
    ctaSub: "Join hundreds of service companies already using ShifTrack to save time and reduce payroll errors.",
    ctaBtn: "Get Started Free — No Credit Card Needed",
    footerTagline: "The workforce management platform built for service companies. Schedule, track, and report — all in one place.",
    footerCols: [
      { title: "Product", links: [{ label: "Features", href: "#features" }, { label: "Pricing", href: "#pricing" }, { label: "Demo", href: "#" }] },
      { title: "Company", links: [{ label: "About", href: "#" }, { label: "Blog", href: "#" }, { label: "Careers", href: "#" }] },
      { title: "Support", links: [{ label: "Documentation", href: "#" }, { label: "Contact", href: "#" }, { label: "Status", href: "/api/health" }] },
    ],
    copyright: "© 2025 ShifTrack. All rights reserved.",
  },

  it: {
    nav: { login: "Accedi", getStarted: "Inizia Gratis" },
    hero: {
      title1: "Gestisci il Tuo Personale",
      titleAccent: "in Modo Intelligente",
      title2: "— Non Faticoso",
      sub: "ShifTrack è la piattaforma all-in-one per le aziende di servizi per pianificare i turni, tracciare le presenze GPS e gestire le paghe — tutto in tempo reale.",
      cta1: "Inizia la Prova Gratuita",
      cta2: "Guarda la Demo",
    },
    stats: [
      { value: "10.000+", label: "Dipendenti Attivi" },
      { value: "500+", label: "Aziende" },
      { value: "99.9%", label: "Disponibilità" },
      { value: "4.9★", label: "Valutazione" },
    ],
    featuresTitle: "Tutto Ciò di Cui il Tuo Team ha Bisogno",
    featuresSub: "Dalla pianificazione alle paghe, ShifTrack copre ogni fase della gestione del personale.",
    features: [
      { icon: "📍", title: "Presenze GPS", desc: "I dipendenti timbrano con verifica GPS. Sai esattamente chi è in sede, in tempo reale, con avvisi geofence per timbrature fuori area." },
      { icon: "📅", title: "Pianificazione Intelligente", desc: "Crea modelli di turno, assegna con drag-and-drop e pianifica interi team in pochi minuti. Niente più fogli di calcolo." },
      { icon: "📊", title: "Rapporti Presenze", desc: "Rapporti automatici per ore totali, straordinari, ritardi e assenze — filtrabili per dipendente, sede o periodo." },
      { icon: "⚙️", title: "Motore Politiche", desc: "Imposta tolleranze, regole straordinari, gestione pause e politiche per timbrature mancanti. Il sistema le applica automaticamente." },
      { icon: "🔒", title: "Accesso Basato su Ruoli", desc: "Permessi granulari per ruoli di admin, manager e supervisore. Ogni utente vede solo ciò di cui ha bisogno." },
      { icon: "🏢", title: "Gestione Multi-Sede", desc: "Gestisci sedi e posizioni illimitate per cliente. Assegna dipendenti su più sedi con facilità." },
      { icon: "📱", title: "App Mobile per Dipendenti", desc: "I dipendenti timbrano dal telefono, visualizzano i turni e controllano la propria storia — senza installare app." },
      { icon: "🔔", title: "Avvisi Automatici", desc: "Notifiche istantanee per timbrature mancanti, ritardi e modifiche al turno. Tieni i manager aggiornati senza inseguimenti manuali." },
      { icon: "📤", title: "Esportazione CSV", desc: "Esporta presenze e rapporti in CSV per l'elaborazione paghe in secondi. Compatibile con qualsiasi sistema paghe." },
    ],
    howTitle: "Operativo in Pochi Minuti",
    howSub: "ShifTrack è progettato per essere implementato rapidamente. Nessuna configurazione complessa.",
    steps: [
      { title: "Crea il Tuo Account", desc: "Registrati e configura il profilo aziendale, sedi e posizioni in pochi minuti." },
      { title: "Aggiungi i Dipendenti", desc: "Importa o aggiungi manualmente i dipendenti. Ognuno riceve un accesso sicuro al portale." },
      { title: "Costruisci il Calendario", desc: "Crea modelli di turno e assegnali ai dipendenti. La pianificazione di massa richiede secondi." },
      { title: "Monitora in Tempo Reale", desc: "I dipendenti timbrano via GPS. Vedi le presenze live sul tuo pannello immediatamente." },
    ],
    pricingTitle: "Prezzi Semplici e Trasparenti",
    pricingSub: "Nessun costo nascosto. Annulla in qualsiasi momento.",
    plans: [
      { name: "Starter", price: "29€", period: "/mese", desc: "Perfetto per piccoli team.", features: ["Fino a 25 dipendenti", "1 sede", "Presenze GPS", "Rapporti base", "Supporto email"], cta: "Inizia Prova Gratuita" },
      { name: "Professional", badge: "Più Popolare", price: "79€", period: "/mese", desc: "Per aziende in crescita con più sedi.", features: ["Fino a 100 dipendenti", "Sedi illimitate", "GPS + geofence", "Rapporti avanzati", "Motore politiche", "Esportazione CSV", "Supporto prioritario"], cta: "Inizia Prova Gratuita", featured: true },
      { name: "Enterprise", price: "Custom", period: "", desc: "Per grandi organizzazioni.", features: ["Dipendenti illimitati", "Sedi illimitate", "Tutte le funzionalità", "Integrazioni custom", "Garanzia SLA", "Supporto dedicato"], cta: "Contatta le Vendite" },
    ],
    ctaTitle: "Pronto a Prendere il Controllo del Tuo Personale?",
    ctaSub: "Unisciti a centinaia di aziende di servizi che usano ShifTrack per risparmiare tempo e ridurre gli errori nelle paghe.",
    ctaBtn: "Inizia Gratis — Nessuna Carta di Credito Richiesta",
    footerTagline: "La piattaforma di gestione del personale costruita per le aziende di servizi.",
    footerCols: [
      { title: "Prodotto", links: [{ label: "Funzionalità", href: "#features" }, { label: "Prezzi", href: "#pricing" }, { label: "Demo", href: "#" }] },
      { title: "Azienda", links: [{ label: "Chi Siamo", href: "#" }, { label: "Blog", href: "#" }, { label: "Lavora con Noi", href: "#" }] },
      { title: "Supporto", links: [{ label: "Documentazione", href: "#" }, { label: "Contatti", href: "#" }, { label: "Stato", href: "/api/health" }] },
    ],
    copyright: "© 2025 ShifTrack. Tutti i diritti riservati.",
  },

  ar: {
    nav: { login: "تسجيل الدخول", getStarted: "ابدأ مجاناً" },
    hero: {
      title1: "أدر فريقك",
      titleAccent: "بذكاء",
      title2: "— لا بجهد",
      sub: "ShifTrack هي المنصة الشاملة لشركات الخدمات لجدولة الورديات وتتبع الحضور بنظام GPS وإدارة الرواتب — كل ذلك في الوقت الفعلي.",
      cta1: "ابدأ التجربة المجانية",
      cta2: "شاهد العرض",
    },
    stats: [
      { value: "+10,000", label: "موظف نشط" },
      { value: "+500", label: "شركة" },
      { value: "99.9%", label: "وقت التشغيل" },
      { value: "4.9★", label: "التقييم" },
    ],
    featuresTitle: "كل ما يحتاجه فريقك",
    featuresSub: "من الجدولة إلى الرواتب، يغطي ShifTrack كل خطوة في إدارة القوى العاملة.",
    features: [
      { icon: "📍", title: "حضور بنظام GPS", desc: "يسجّل الموظفون حضورهم بالتحقق عبر GPS. اعرف بالضبط من هو في الموقع، في الوقت الفعلي، مع تنبيهات التحديد الجغرافي." },
      { icon: "📅", title: "جدولة ذكية", desc: "أنشئ قوالب الورديات، وخصّصها بالسحب والإفلات، وجدوِل فرقاً كاملة في دقائق. لا مزيد من جداول البيانات." },
      { icon: "📊", title: "تقارير الحضور", desc: "تقارير آلية للساعات الإجمالية والعمل الإضافي والتأخيرات والغيابات — قابلة للتصفية حسب الموظف أو الموقع أو الفترة الزمنية." },
      { icon: "⚙️", title: "محرك السياسات", desc: "حدد فترات السماح وقواعد العمل الإضافي ومعالجة فترات الراحة وسياسات التسجيل المفقود. يطبقها النظام تلقائياً." },
      { icon: "🔒", title: "وصول مبني على الأدوار", desc: "صلاحيات دقيقة لأدوار المسؤول والمدير والمشرف. كل مستخدم يرى فقط ما يحتاجه." },
      { icon: "🏢", title: "إدارة مواقع متعددة", desc: "أدر مواقع ومناصب غير محدودة لكل عميل. عيّن الموظفين في مواقع متعددة بسهولة." },
      { icon: "📱", title: "تطبيق موظف على الجوال", desc: "يسجّل الموظفون حضورهم من هاتفهم، ويعرضون الجداول الزمنية ويراجعون سجلاتهم الخاصة — دون تثبيت تطبيق." },
      { icon: "🔔", title: "تنبيهات آلية", desc: "إشعارات فورية لعمليات التسجيل المفقودة والتأخيرات وتغييرات الجدول. ابقِ المدراء على اطلاع دون متابعة يدوية." },
      { icon: "📤", title: "تصدير CSV", desc: "صدّر أي حضور أو تقرير إلى CSV لمعالجة الرواتب في ثوانٍ. يعمل مع أي نظام رواتب." },
    ],
    howTitle: "جاهز للعمل في دقائق",
    howSub: "صُمّم ShifTrack للنشر السريع. لا إعداد معقد، لا تأهيل طويل.",
    steps: [
      { title: "أنشئ حسابك", desc: "سجّل وأعدّ ملف الشركة والمواقع والمناصب في دقائق." },
      { title: "أضف موظفيك", desc: "استورد أو أضف الموظفين يدوياً. يحصل كل موظف على دخول آمن لبوابة الموظفين." },
      { title: "ابنِ جدولك الزمني", desc: "أنشئ قوالب الورديات وعيّنها للموظفين. الجدولة الجماعية تستغرق ثوانٍ." },
      { title: "تابع في الوقت الفعلي", desc: "يسجّل الموظفون عبر GPS. ترى الحضور الحي على لوحتك فوراً." },
    ],
    pricingTitle: "أسعار بسيطة وشفافة",
    pricingSub: "لا رسوم خفية. إلغاء في أي وقت.",
    plans: [
      { name: "المبتدئ", price: "$29", period: "/شهر", desc: "مثالي للفرق الصغيرة.", features: ["حتى 25 موظفاً", "موقع واحد", "حضور GPS", "تقارير أساسية", "دعم بالبريد"], cta: "ابدأ التجربة المجانية" },
      { name: "الاحترافي", badge: "الأكثر شعبية", price: "$79", period: "/شهر", desc: "للشركات النامية بمواقع متعددة.", features: ["حتى 100 موظف", "مواقع غير محدودة", "GPS + تحديد جغرافي", "تقارير متقدمة", "محرك السياسات", "تصدير CSV", "دعم أولوي"], cta: "ابدأ التجربة المجانية", featured: true },
      { name: "المؤسسي", price: "مخصص", period: "", desc: "للمنظمات الكبيرة.", features: ["موظفون غير محدودون", "مواقع غير محدودة", "جميع الميزات", "تكاملات مخصصة", "ضمان SLA", "دعم مخصص"], cta: "تواصل مع المبيعات" },
    ],
    ctaTitle: "هل أنت مستعد للسيطرة على قوتك العاملة؟",
    ctaSub: "انضم إلى مئات شركات الخدمات التي تستخدم ShifTrack لتوفير الوقت وتقليل أخطاء الرواتب.",
    ctaBtn: "ابدأ مجاناً — لا بطاقة ائتمان مطلوبة",
    footerTagline: "منصة إدارة القوى العاملة المبنية لشركات الخدمات. الجدولة والتتبع والتقارير — كل ذلك في مكان واحد.",
    footerCols: [
      { title: "المنتج", links: [{ label: "الميزات", href: "#features" }, { label: "الأسعار", href: "#pricing" }, { label: "العرض", href: "#" }] },
      { title: "الشركة", links: [{ label: "من نحن", href: "#" }, { label: "المدونة", href: "#" }, { label: "وظائف", href: "#" }] },
      { title: "الدعم", links: [{ label: "التوثيق", href: "#" }, { label: "التواصل", href: "#" }, { label: "الحالة", href: "/api/health" }] },
    ],
    copyright: "© 2025 ShifTrack. جميع الحقوق محفوظة.",
  },
};

export default function LandingPage() {
  const { lang, setLang } = useT();
  const c = CONTENT[lang];
  const isRtl = lang === "ar";

  return (
    <div className="landing" dir={isRtl ? "rtl" : "ltr"}>
      {/* NAV */}
      <nav className="landing-nav">
        <div className="landing-logo">Shif<span style={{color:"#0f172a"}}>Track</span></div>
        <a href="#features" style={{fontSize:14,color:"var(--muted)",fontWeight:500,textDecoration:"none"}}>
          {lang === "ar" ? "الميزات" : lang === "it" ? "Funzionalità" : "Features"}
        </a>
        <a href="#pricing" style={{fontSize:14,color:"var(--muted)",fontWeight:500,textDecoration:"none"}}>
          {lang === "ar" ? "الأسعار" : lang === "it" ? "Prezzi" : "Pricing"}
        </a>
        <div style={{display:"flex",gap:4,marginLeft:isRtl?"0":"auto",marginRight:isRtl?"auto":"0"}}>
          {(["en","it","ar"] as Lang[]).map(l => (
            <button key={l} onClick={()=>setLang(l)} style={{padding:"4px 8px",borderRadius:6,border:`1px solid ${lang===l?"var(--accent)":"var(--border)"}`,background:lang===l?"var(--accent)":"transparent",color:lang===l?"#fff":"var(--muted)",fontSize:12,fontWeight:600,cursor:"pointer"}}>
              {l==="en"?"🇬🇧 EN":l==="it"?"🇮🇹 IT":"🇸🇦 عر"}
            </button>
          ))}
        </div>
        <Link href="/login" className="landing-btn-secondary" style={{padding:"8px 20px",fontSize:14}}>{c.nav.login}</Link>
        <Link href="/login" className="landing-btn-primary" style={{padding:"8px 20px",fontSize:14}}>{c.nav.getStarted}</Link>
      </nav>

      {/* HERO */}
      <section className="landing-hero">
        <h1>
          {c.hero.title1} <span>{c.hero.titleAccent}</span>{c.hero.title2}
        </h1>
        <p>{c.hero.sub}</p>
        <div className="landing-hero-btns">
          <Link href="/login" className="landing-btn-primary">🚀 {c.hero.cta1}</Link>
          <a href="#how" className="landing-btn-secondary">▶ {c.hero.cta2}</a>
        </div>
        {/* Mock dashboard preview */}
        <div style={{marginTop:60,maxWidth:900,margin:"60px auto 0",background:"#fff",borderRadius:20,border:"1px solid var(--border)",boxShadow:"0 24px 80px rgba(15,23,42,.12)",overflow:"hidden"}}>
          <div style={{background:"#0f172a",padding:"10px 16px",display:"flex",gap:6}}>
            <span style={{width:10,height:10,background:"#ef4444",borderRadius:"50%",display:"inline-block"}}/>
            <span style={{width:10,height:10,background:"#f59e0b",borderRadius:"50%",display:"inline-block"}}/>
            <span style={{width:10,height:10,background:"#22c55e",borderRadius:"50%",display:"inline-block"}}/>
            <span style={{marginLeft:12,fontSize:11,color:"rgba(255,255,255,.4)"}}>app.shiftrack.io/dashboard</span>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"220px 1fr",minHeight:340}}>
            <div style={{background:"#fff",borderRight:"1px solid var(--border)",padding:"20px 0"}}>
              <div style={{padding:"0 16px 16px",fontWeight:900,color:"var(--accent)",fontSize:16,borderBottom:"1px solid var(--border)",marginBottom:8}}>ShifTrack</div>
              {["◈ Dashboard","👥 Employees","📍 Sites","📅 Schedule","✅ Attendance","📊 Reports"].map((item,i)=>(
                <div key={i} style={{padding:"9px 16px",fontSize:13,color:i===0?"var(--accent)":"var(--muted)",background:i===0?"var(--accent-weak)":"transparent",fontWeight:i===0?600:400,cursor:"pointer"}}>{item}</div>
              ))}
            </div>
            <div style={{padding:24,background:"var(--bg)"}}>
              <div style={{fontSize:18,fontWeight:700,marginBottom:16,color:"#0f172a"}}>
                {lang==="ar"?"لوحة التحكم":lang==="it"?"Pannello di Controllo":"Dashboard"}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:16}}>
                {[
                  {label:lang==="ar"?"الموظفون":lang==="it"?"Dipendenti":"Employees",value:"48",color:"var(--accent)"},
                  {label:lang==="ar"?"حاضرون":lang==="it"?"Presenti":"Present",value:"42",color:"var(--ok)"},
                  {label:lang==="ar"?"غائبون":lang==="it"?"Assenti":"Absent",value:"3",color:"var(--bad)"},
                ].map((s,i)=>(
                  <div key={i} style={{background:"#fff",borderRadius:10,padding:"14px 16px",border:"1px solid var(--border)"}}>
                    <div style={{fontSize:11,color:"var(--muted)",textTransform:"uppercase",letterSpacing:".06em"}}>{s.label}</div>
                    <div style={{fontSize:28,fontWeight:900,color:s.color,marginTop:4}}>{s.value}</div>
                  </div>
                ))}
              </div>
              <div style={{background:"#fff",borderRadius:10,border:"1px solid var(--border)",overflow:"hidden"}}>
                <div style={{padding:"10px 14px",borderBottom:"1px solid var(--border)",fontSize:12,fontWeight:600,color:"var(--muted)",textTransform:"uppercase",letterSpacing:".06em"}}>
                  {lang==="ar"?"الحضور الأخير":lang==="it"?"Presenze Recenti":"Recent Attendance"}
                </div>
                {[
                  {name:"Ahmed Hassan",site:"Tower A",time:"08:02",status:"present"},
                  {name:"Sarah Johnson",site:"HQ Office",time:"08:15",status:"present"},
                  {name:"Marco Rossi",site:"Site B",time:"—",status:"absent"},
                ].map((row,i)=>(
                  <div key={i} style={{padding:"10px 14px",borderBottom:i<2?"1px solid var(--border)":"none",display:"flex",alignItems:"center",gap:12}}>
                    <div style={{width:28,height:28,borderRadius:"50%",background:"var(--accent-weak)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:"var(--accent)",flexShrink:0}}>
                      {row.name.charAt(0)}
                    </div>
                    <div style={{flex:1}}>
                      <div style={{fontSize:13,fontWeight:600,color:"#0f172a"}}>{row.name}</div>
                      <div style={{fontSize:11,color:"var(--muted)"}}>{row.site}</div>
                    </div>
                    <div style={{fontSize:12,color:"var(--muted)"}}>{row.time}</div>
                    <span style={{padding:"3px 8px",borderRadius:99,fontSize:11,fontWeight:600,background:row.status==="present"?"var(--ok-weak)":"var(--bad-weak)",color:row.status==="present"?"var(--ok)":"var(--bad)"}}>
                      {row.status==="present"?(lang==="ar"?"حاضر":lang==="it"?"Presente":"Present"):(lang==="ar"?"غائب":lang==="it"?"Assente":"Absent")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS BAR */}
      <div className="landing-stats">
        {c.stats.map((s,i)=>(
          <div key={i} className="landing-stat">
            <div className="landing-stat-value">{s.value}</div>
            <div className="landing-stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* FEATURES */}
      <section className="landing-section" id="features">
        <h2 className="landing-section-title">{c.featuresTitle}</h2>
        <p className="landing-section-sub">{c.featuresSub}</p>
        <div className="landing-features">
          {c.features.map((f,i)=>(
            <div key={i} className="landing-feature">
              <div className="landing-feature-icon">{f.icon}</div>
              <div className="landing-feature-title">{f.title}</div>
              <div className="landing-feature-desc">{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="landing-section landing-section-alt" id="how">
        <h2 className="landing-section-title">{c.howTitle}</h2>
        <p className="landing-section-sub">{c.howSub}</p>
        <div className="landing-how">
          {c.steps.map((s,i)=>(
            <div key={i} className="landing-step">
              <div className="landing-step-num">{i+1}</div>
              <div className="landing-step-title">{s.title}</div>
              <div className="landing-step-desc">{s.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section className="landing-section" id="pricing">
        <h2 className="landing-section-title">{c.pricingTitle}</h2>
        <p className="landing-section-sub">{c.pricingSub}</p>
        <div className="landing-pricing">
          {c.plans.map((plan,i)=>(
            <div key={i} className={`landing-plan${plan.featured?" featured":""}`}>
              {plan.badge && <div className="landing-plan-badge">{plan.badge}</div>}
              {!plan.badge && <div style={{height:26}} />}
              <div className="landing-plan-name">{plan.name}</div>
              <div className="landing-plan-price">{plan.price}<span>{plan.period}</span></div>
              <div className="landing-plan-desc">{plan.desc}</div>
              <ul className="landing-plan-features">
                {plan.features.map((f,j)=>(<li key={j}><span>✓</span>{f}</li>))}
              </ul>
              <Link href="/login" className={plan.featured?"landing-btn-primary":"landing-btn-secondary"} style={{display:"block",textAlign:"center",width:"100%",boxSizing:"border-box"}}>
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="landing-cta">
        <h2>{c.ctaTitle}</h2>
        <p>{c.ctaSub}</p>
        <Link href="/login" className="landing-btn-primary" style={{fontSize:17,padding:"16px 40px"}}>
          🚀 {c.ctaBtn}
        </Link>
      </section>

      {/* FOOTER */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div>
            <div className="landing-footer-brand">ShifTrack</div>
            <div className="landing-footer-tagline">{c.footerTagline}</div>
          </div>
          {c.footerCols.map((col,i)=>(
            <div key={i} className="landing-footer-col">
              <h4>{col.title}</h4>
              {col.links.map((link,j)=>(<a key={j} href={link.href}>{link.label}</a>))}
            </div>
          ))}
        </div>
        <div className="landing-footer-bottom">
          <span>{c.copyright}</span>
          <div style={{display:"flex",gap:4}}>
            {(["en","it","ar"] as Lang[]).map(l=>(
              <button key={l} onClick={()=>setLang(l)} style={{padding:"3px 8px",borderRadius:5,border:`1px solid ${lang===l?"rgba(255,255,255,.4)":"rgba(255,255,255,.15)"}`,background:"transparent",color:lang===l?"#fff":"rgba(255,255,255,.4)",fontSize:11,cursor:"pointer"}}>
                {l==="en"?"EN":l==="it"?"IT":"عر"}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
