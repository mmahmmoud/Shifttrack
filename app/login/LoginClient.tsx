"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/context";
import LangSwitcher from "@/components/LangSwitcher";

export default function LoginClient() {
  const router = useRouter();
  const { t } = useT();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || t("loginFailed")); return; }
      router.push(data.redirect || "/dashboard");
      router.refresh();
    } catch { setError(t("networkError")); }
    finally { setLoading(false); }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="card">
          <div className="card-body" style={{ padding: 32 }}>
            <div style={{ textAlign: "center", marginBottom: 28 }}>
              <div style={{ fontSize: 28, fontWeight: 900, color: "var(--accent)", marginBottom: 4 }}>{t("appName")}</div>
              <div style={{ color: "var(--muted)", fontSize: 13 }}>{t("appTagline")}</div>
            </div>

            <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
              <LangSwitcher />
            </div>

            {error && <div className="notice bad" style={{ marginBottom: 16 }}>{error}</div>}

            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label className="label">{t("username")}</label>
                <input className="input" type="text" value={username} onChange={e => setUsername(e.target.value)}
                  placeholder={t("enterUsername")} autoComplete="username" required />
              </div>
              <div className="form-group">
                <label className="label">{t("password")}</label>
                <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)}
                  placeholder={t("enterPassword")} autoComplete="current-password" required />
              </div>
              <button className="btn primary" type="submit" disabled={loading}
                style={{ width: "100%", marginTop: 8, padding: "11px 16px" }}>
                {loading ? t("signingIn") : t("signIn")}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
