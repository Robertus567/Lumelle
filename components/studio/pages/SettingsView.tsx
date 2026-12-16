"use client";
import { useT } from "@/components/common/Lang";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Leaf, KeyRound, Type, Volume2, Store, Clock, UserRound, Eye, EyeOff } from "lucide-react";
import type { Shop } from "@/lib/types";
import { rupiah } from "@/lib/format";
import { updateShop, setEasyMode } from "@/lib/actions/studio";
import { changeOwnPassword } from "@/lib/actions/team";
import { sfxEnabled, setSfxEnabled } from "@/lib/client/sfx";
import { PageHeader, Field, YarnLoader, Badge, useToast, cx } from "@/components/ui";
import { Toggle } from "./ProductsView";

export function SettingsView({
  shop,
  me,
  canShop,
  ai,
}: {
  shop: Shop;
  me: { name: string; username: string; role: "owner" | "staff" };
  canShop: boolean;
  ai: { enabled: boolean; used: number; limit: number } | null;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [wage, setWage] = useState(shop.hourly_wage);
  const [hpd, setHpd] = useState(shop.hours_per_day);
  const [dpw, setDpw] = useState(shop.days_per_week);
  const [easy, setEasy] = useState(false);
  const [sound, setSound] = useState(true);
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    setEasy(document.documentElement.dataset.easy === "true");
    setSound(sfxEnabled());
    const f = () => setSound(sfxEnabled());
    window.addEventListener("lumelle-sfx", f);
    return () => window.removeEventListener("lumelle-sfx", f);
  }, []);

  const toggleEasy = async (on: boolean) => {
    setEasy(on);
    localStorage.setItem("lumelle_easy", on ? "1" : "0");
    if (on) document.documentElement.dataset.easy = "true";
    else delete document.documentElement.dataset.easy;
    if (me.role === "owner") await setEasyMode(on);
    toast(on ? t("Huruf diperbesar", "Larger text") : t("Ukuran huruf normal", "Normal text size"));
  };

  return (
    <div className="rise">
      <PageHeader eyebrow={t("Kursi santai", "Lounge chair")} accent="#5B5870" title={t("Pengaturan", "Settings")} desc={t("Atur akunmu, tampilan, dan data toko.", "Manage your account, display, and shop data.")} />

      <div className="grid gap-6 @5xl:grid-cols-2">
        {/* Akun */}
        <section className="card p-5 sm:p-6">
          <SectionTitle icon={<UserRound size={19} />} color="#9B2C5E" title={t("Akun saya", "My account")} />
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[16px] bg-paper-2/70 px-4 py-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-grad text-[1.1rem] font-bold text-white">{me.name.slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0 flex-[1_1_9rem]">
              <p className="font-semibold">{me.name}</p>
              <p className="truncate text-[0.9rem] text-ink-2">{me.role === "owner" ? me.username : `@${me.username}`}</p>
            </div>
            <Badge tone={me.role === "owner" ? "berry" : "iris"}>{me.role === "owner" ? t("Pemilik toko", "Shop owner") : t("Tim", "Team")}</Badge>
          </div>
          <PasswordForm />
        </section>

        {/* Tampilan */}
        <section className="card p-5 sm:p-6">
          <SectionTitle icon={<Type size={19} />} color="#3E7CC2" title={t("Tampilan & suara", "Display & sound")} />
          <div className="mt-4 grid gap-3">
            <Toggle checked={easy} onChange={toggleEasy} label={t("Mode Mudah: huruf & tombol lebih besar", "Easy Mode: larger text & buttons")} />
            <Toggle
              checked={sound}
              onChange={(v) => {
                setSfxEnabled(v);
                setSound(v);
              }}
              label={t("Efek suara saat menekan tombol", "Sound effects when pressing buttons")}
            />
            <p className="flex items-start gap-2 text-[0.88rem] text-ink-3">
              <Volume2 size={15} className="mt-0.5 shrink-0" />{t(" Suara juga bisa dimatikan dari ikon speaker di pojok atas.", " Sound can also be muted from the speaker icon in the top corner.")}
            </p>
          </div>
          {ai && (
            <div className="mt-6 border-t border-line pt-5">
              <p className="font-semibold">{t("Pemakaian AI hari ini", "AI usage today")}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {ai.enabled ? (
                  <Badge tone="teal">
                    <Sparkles size={15} />
                    {t("AI aktif", "AI active")}
                  </Badge>
                ) : (
                  <Badge tone="warn">
                    <Leaf size={15} />
                    {t("Asisten otomatis (tanpa AI)", "Automatic assistant (no AI)")}
                  </Badge>
                )}
                <span className="text-ink-2 tabular">
                  {ai.used}{t(" dari ", " of ")}{ai.limit}{t(" kali", " times")}
                </span>
              </div>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-paper-2">
                <div className="h-full rounded-full bg-grad-cool" style={{ width: `${Math.min(100, (ai.used / Math.max(1, ai.limit)) * 100)}%` }} />
              </div>
              <p className="mt-2 text-[0.88rem] text-ink-3">{t("Kalau jatah habis, semua fitur tetap jalan dengan asisten otomatis.", "If the quota runs out, every feature keeps working with the automatic assistant.")}</p>
            </div>
          )}
        </section>
      </div>

      {canShop ? (
        <form
          className="mt-6 grid gap-6"
          action={async (fd) => {
            setBusy(true);
            const r = await updateShop(fd);
            setBusy(false);
            if (!r.ok) return setErr(r.error);
            setErr("");
            toast(t("Pengaturan toko tersimpan", "Shop settings saved"));
            router.refresh();
          }}
        >
          <section className="card grid gap-5 p-5 sm:p-6 @2xl:grid-cols-2">
            <div className="@2xl:col-span-2">
              <SectionTitle icon={<Store size={19} />} color="#D9841C" title={t("Profil toko", "Shop profile")} />
              <p className="mt-1 text-[0.93rem] text-ink-2">{t("Tampil di website toko dan halaman Jelajah.", "Shown on the shop website and the Explore page.")}</p>
            </div>
            <Field label={t("Nama toko", "Shop name")} required>
              <input name="name" className="input" defaultValue={shop.name} required minLength={3} maxLength={60} />
            </Field>
            <Field label={t("Kota", "City")}>
              <input name="city" className="input" defaultValue={shop.city} maxLength={60} placeholder="Semarang" />
            </Field>
            <Field label={t("Slogan singkat", "Short tagline")} className="@2xl:col-span-2">
              <input name="tagline" className="input" defaultValue={shop.tagline} maxLength={120} placeholder={t("Karya buatan tangan dari rumah", "Handmade works from home")} />
            </Field>
            <Field label={t("Nomor WhatsApp", "WhatsApp number")} hint={t("Untuk tombol “Chat penjual” di website.", "For the “Chat seller” button on the website.")}>
              <input name="whatsapp" className="input" inputMode="tel" defaultValue={shop.whatsapp} placeholder="0812xxxx" />
            </Field>
            <Field label={t("Instagram (tanpa @)", "Instagram (without @)")}>
              <input name="instagram" className="input" defaultValue={shop.instagram} placeholder={t("namatoko", "shopname")} />
            </Field>
          </section>

          <section className="card grid gap-6 p-5 sm:p-6 @2xl:grid-cols-3">
            <div className="@2xl:col-span-3">
              <SectionTitle icon={<Clock size={19} />} color="#1E7C74" title={t("Waktu kerja & upah", "Work time & wage")} />
              <p className="mt-1 text-[0.93rem] text-ink-2">{t("Dipakai untuk memperkirakan tanggal selesai pesanan dan menghitung Harga Adil.", "Used to estimate order finish dates and calculate Fair Price.")}</p>
            </div>
            <RangeField label={t("Jam kerja per hari", "Work hours per day")} show={t(`${hpd} jam`, `${hpd} h`)} name="hours_per_day" min={0.5} max={12} step={0.5} value={hpd} onChange={setHpd} />
            <RangeField label={t("Hari kerja per minggu", "Work days per week")} show={t(`${dpw} hari`, `${dpw} days`)} name="days_per_week" min={1} max={7} step={1} value={dpw} onChange={setDpw} />
            <RangeField label={t("Upah per jam", "Hourly wage")} show={rupiah(wage)} name="hourly_wage" min={5000} max={50000} step={1000} value={wage} onChange={setWage} />
            <p className="rounded-[16px] bg-teal-soft/70 p-4 font-medium @2xl:col-span-3">
              {t("Kapasitasmu ", "Your capacity: ")}{Math.round(hpd * dpw * 10) / 10}{t(" jam per minggu. Kalau semua terisi, upahmu sekitar ", " hours per week. If it is all filled, your wage is about ")}{rupiah(hpd * dpw * wage * 4)}{t(" per bulan.", " per month.")}
            </p>
          </section>

          {err && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
          <div className="flex justify-end">
            <button className="btn btn-primary" disabled={busy}>
              {busy ? <YarnLoader /> : t("Simpan pengaturan toko", "Save shop settings")}
            </button>
          </div>
        </form>
      ) : (
        <p className="card mt-6 p-5 text-[0.93rem] text-ink-2">{t("Profil toko dan jam kerja hanya bisa diubah pemilik toko atau tim yang diberi akses.", "Shop profile and work hours can only be changed by the shop owner or team members with access.")}</p>
      )}
    </div>
  );
}

function SectionTitle({ icon, color, title }: { icon: React.ReactNode; color: string; title: string }) {
  return (
    <h2 className="flex items-center gap-2.5 text-[1.15rem] font-semibold">
      <span className="grid h-9 w-9 place-items-center rounded-[11px] text-white" style={{ background: color }}>
        {icon}
      </span>
      {title}
    </h2>
  );
}

function RangeField({ label, show, name, min, max, step, value, onChange }: { label: string; show: string; name: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2">
        <span className="field-label !mb-0">{label}</span>
        <span className="font-bold text-teal tabular">{show}</span>
      </span>
      <input name={name} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-2 w-full accent-[#1E7C74]" />
    </label>
  );
}

function PasswordForm() {
  const t = useT();
  const [oldPw, setOld] = useState("");
  const [newPw, setNew] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form
      className="mt-5 grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const r = await changeOwnPassword(oldPw, newPw);
        setBusy(false);
        setMsg(r.ok ? { ok: true, text: t("Kata sandi berhasil diganti.", "Password changed successfully.") } : { ok: false, text: r.error });
        if (r.ok) {
          setOld("");
          setNew("");
        }
      }}
    >
      <p className="flex items-center gap-2 font-semibold">
        <KeyRound size={17} className="text-berry" />{t(" Ganti kata sandi", " Change password")}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Kata sandi lama", "Old password")}>
          <input type={show ? "text" : "password"} className="input" value={oldPw} onChange={(e) => setOld(e.target.value)} autoComplete="current-password" />
        </Field>
        <Field label={t("Kata sandi baru", "New password")} hint={t("Minimal 8 karakter.", "At least 8 characters.")}>
          <input type={show ? "text" : "password"} className="input" value={newPw} onChange={(e) => setNew(e.target.value)} autoComplete="new-password" minLength={8} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShow((s) => !s)}>
          {show ? <EyeOff size={15} /> : <Eye size={15} />} {show ? t("Sembunyikan", "Hide") : t("Tampilkan", "Show")}
        </button>
        <button className="btn btn-dark btn-sm ml-auto" disabled={busy || !oldPw || newPw.length < 8}>
          {busy ? <YarnLoader size={16} /> : t("Ganti kata sandi", "Change password")}
        </button>
      </div>
      {msg && <p role="status" className={cx("rounded-[12px] px-3.5 py-2.5 text-[0.92rem] font-medium", msg.ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>{msg.text}</p>}
    </form>
  );
}
