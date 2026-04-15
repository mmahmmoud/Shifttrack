"use client";
import { useT } from "@/lib/i18n/context";
import type { Lang } from "@/lib/i18n/translations";

const LANGS: { code: Lang; label: string; flag: string }[] = [
  { code: "en", label: "EN", flag: "🇬🇧" },
  { code: "it", label: "IT", flag: "🇮🇹" },
  { code: "ar", label: "عر", flag: "🇸🇦" },
];

export default function LangSwitcher({ style }: { style?: React.CSSProperties }) {
  const { lang, setLang } = useT();

  return (
    <div style={{ display: "flex", gap: 4, ...style }}>
      {LANGS.map(l => (
        <button
          key={l.code}
          onClick={() => setLang(l.code)}
          style={{
            padding: "4px 10px",
            borderRadius: 6,
            border: `1px solid ${lang === l.code ? "var(--accent)" : "var(--border)"}`,
            background: lang === l.code ? "var(--accent)" : "transparent",
            color: lang === l.code ? "#fff" : "var(--muted)",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            transition: "all .15s",
          }}
        >
          {l.flag} {l.label}
        </button>
      ))}
    </div>
  );
}
