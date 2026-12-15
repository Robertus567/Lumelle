"use client";
import { createContext, useContext, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { LANG_COOKIE, makeT, pick, type Lang, type Pair } from "@/lib/i18n";

const Ctx = createContext<Lang>("id");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
export function useT() {
  const lang = useContext(Ctx);
  return useMemo(() => {
    const t = makeT(lang);
    return Object.assign(t, { lang, p: (x: Pair) => pick(lang, x) });
  }, [lang]);
}

export function setLangCookie(l: Lang) {
  document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.lang = l;
}

/** Tombol ganti bahasa ID ⇄ EN. */
export function LangToggle({ className = "", tone = "btn-ghost", compact }: { className?: string; tone?: string; compact?: boolean }) {
  const lang = useLang();
  const router = useRouter();
  const [pending, start] = useTransition();
  const next: Lang = lang === "id" ? "en" : "id";
  return (
    <button
      type="button"
      className={`btn btn-sm ${tone} ${compact ? "btn-icon" : ""} ${className}`}
      disabled={pending}
      onClick={() => {
        setLangCookie(next);
        start(() => router.refresh());
      }}
      title={lang === "id" ? "Switch to English" : "Ganti ke Bahasa Indonesia"}
      aria-label={lang === "id" ? "Switch to English" : "Ganti ke Bahasa Indonesia"}
    >
      {compact ? <span className="text-[0.78rem] font-bold tracking-wide">{lang === "id" ? "EN" : "ID"}</span> : <><Languages size={16} /> {lang === "id" ? "EN" : "ID"}</>}
    </button>
  );
}
