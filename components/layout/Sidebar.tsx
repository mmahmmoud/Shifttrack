"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/context";
import LangSwitcher from "@/components/LangSwitcher";

type NavItem = { href: string; labelKey: string; icon: string };

type Props = {
  role: "TOPADMIN" | "CLIENT_ADMIN" | "CLIENT_STAFF" | "EMPLOYEE";
  username: string;
};

export default function Sidebar({ role, username }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useT();

  const saasNav: NavItem[] = [
    { href: "/saas/dashboard", labelKey: "dashboard", icon: "◈" },
    { href: "/saas/clients",   labelKey: "clients",   icon: "🏢" },
  ];

  const clientAdminNav: NavItem[] = [
    { href: "/dashboard",  labelKey: "dashboard",  icon: "◈" },
    { href: "/employees",  labelKey: "employees",  icon: "👥" },
    { href: "/sites",      labelKey: "sites",      icon: "📍" },
    { href: "/schedule",   labelKey: "schedule",   icon: "📅" },
    { href: "/attendance", labelKey: "attendance", icon: "✅" },
    { href: "/reports",    labelKey: "reports",    icon: "📊" },
    { href: "/settings",   labelKey: "settings",   icon: "⚙️" },
  ];

  const clientStaffNav: NavItem[] = [
    { href: "/dashboard",  labelKey: "dashboard",  icon: "◈" },
    { href: "/employees",  labelKey: "employees",  icon: "👥" },
    { href: "/sites",      labelKey: "sites",      icon: "📍" },
    { href: "/schedule",   labelKey: "schedule",   icon: "📅" },
    { href: "/attendance", labelKey: "attendance", icon: "✅" },
    { href: "/reports",    labelKey: "reports",    icon: "📊" },
  ];

  const employeeNav: NavItem[] = [
    { href: "/employee",          labelKey: "todayShifts", icon: "⏱" },
    { href: "/employee/schedule", labelKey: "mySchedule",  icon: "📅" },
  ];

  const nav = role === "TOPADMIN" ? saasNav
    : role === "EMPLOYEE" ? employeeNav
    : role === "CLIENT_ADMIN" ? clientAdminNav
    : clientStaffNav;

  const portalLabel = role === "TOPADMIN" ? t("saasAdmin")
    : role === "EMPLOYEE" ? t("employeePortal")
    : t("clientAdmin");

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        {t("appName")}
        <span>{portalLabel}</span>
      </div>
      <nav className="sidebar-nav">
        {nav.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-link ${pathname === item.href || pathname.startsWith(item.href + "/") ? "active" : ""}`}
          >
            <span style={{ fontSize: 15 }}>{item.icon}</span>
            {t(item.labelKey as any)}
          </Link>
        ))}
      </nav>
      <div className="sidebar-footer">
        <LangSwitcher style={{ padding: "8px 12px 4px" }} />
        <div style={{ padding: "8px 12px", fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>
          <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 2 }}>
            {t("signedInAs")}
          </div>
          <strong style={{ color: "var(--ink)" }}>{username}</strong>
          <div style={{ fontSize: 11, color: "var(--muted)" }}>{role.replace("_", " ")}</div>
        </div>
        <button className="nav-link" onClick={logout} style={{ color: "var(--bad)" }}>
          <span>↩</span> {t("signOut")}
        </button>
      </div>
    </aside>
  );
}
