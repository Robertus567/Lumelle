"use client";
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
    toast(on ? "Huruf diperbesar" : "Ukuran huruf normal");
  };

  return (
    <div className="rise">
      <PageHeader eyebrow="Kursi santai" accent="#5B5870" title="Pengaturan" desc="Atur akunmu, tampilan, dan data toko." />

      <div className="grid gap-6 @5xl:grid-cols-2">
        {/* Akun */}
        <section className="card p-5 sm:p-6">
          <SectionTitle icon={<UserRound size={19} />} color="#9B2C5E" title="Akun saya" />
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[16px] bg-paper-2/70 px-4 py-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-grad text-[1.1rem] font-bold text-white">{me.name.slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0 flex-[1_1_9rem]">
              <p className="font-semibold">{me.name}</p>
              <p className="truncate text-[0.9rem] text-ink-2">{me.role === "owner" ? me.username : `@${me.username}`}</p>
            </div>
            <Badge tone={me.role === "owner" ? "berry" : "iris"}>{me.role === "owner" ? "Pemilik toko" : "Tim"}</Badge>
          </div>
          <PasswordForm />
        </section>

        {/* Tampilan */}
        <section className="card p-5 sm:p-6">
          <SectionTitle icon={<Type size={19} />} color="#3E7CC2" title="Tampilan & suara" />
          <div className="mt-4 grid gap-3">
            <Toggle checked={easy} onChange={toggleEasy} label="Mode Mudah: huruf & tombol lebih besar" />
            <Toggle
              checked={sound}
              onChange={(v) => {
                setSfxEnabled(v);
                setSound(v);
              }}
              label="Efek suara saat menekan tombol"
            />
            <p className="flex items-start gap-2 text-[0.88rem] text-ink-3">
              <Volume2 size={15} className="mt-0.5 shrink-0" /> Suara juga bisa dimatikan dari ikon speaker di pojok atas.
            </p>
          </div>
          {ai && (
            <div className="mt-6 border-t border-line pt-5">
              <p className="font-semibold">Pemakaian AI hari ini</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {ai.enabled ? (
                  <Badge tone="teal">
                    <Sparkles size={15} />
                    AI aktif
                  </Badge>
                ) : (
                  <Badge tone="warn">
                    <Leaf size={15} />
                    Asisten otomatis (tanpa AI)
                  </Badge>
                )}
                <span className="text-ink-2 tabular">
                  {ai.used} dari {ai.limit} kali
                </span>
              </div>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-paper-2">
                <div className="h-full rounded-full bg-grad-cool" style={{ width: `${Math.min(100, (ai.used / Math.max(1, ai.limit)) * 100)}%` }} />
              </div>
              <p className="mt-2 text-[0.88rem] text-ink-3">Kalau jatah habis, semua fitur tetap jalan dengan asisten otomatis.</p>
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
            toast("Pengaturan toko tersimpan");
            router.refresh();
          }}
        >
          <section className="card grid gap-5 p-5 sm:p-6 @2xl:grid-cols-2">
            <div className="@2xl:col-span-2">
              <SectionTitle icon={<Store size={19} />} color="#D9841C" title="Profil toko" />
              <p className="mt-1 text-[0.93rem] text-ink-2">Tampil di website toko dan halaman Jelajah.</p>
            </div>
            <Field label="Nama toko" required>
              <input name="name" className="input" defaultValue={shop.name} required minLength={3} maxLength={60} />
            </Field>
            <Field label="Kota">
              <input name="city" className="input" defaultValue={shop.city} maxLength={60} placeholder="Semarang" />
            </Field>
            <Field label="Slogan singkat" className="@2xl:col-span-2">
              <input name="tagline" className="input" defaultValue={shop.tagline} maxLength={120} placeholder="Crochet bertema laut, dirajut tangan" />
            </Field>
            <Field label="Nomor WhatsApp" hint="Untuk tombol “Chat penjual” di website.">
              <input name="whatsapp" className="input" inputMode="tel" defaultValue={shop.whatsapp} placeholder="0812xxxx" />
            </Field>
            <Field label="Instagram (tanpa @)">
              <input name="instagram" className="input" defaultValue={shop.instagram} placeholder="namatoko" />
            </Field>
          </section>

          <section className="card grid gap-6 p-5 sm:p-6 @2xl:grid-cols-3">
            <div className="@2xl:col-span-3">
              <SectionTitle icon={<Clock size={19} />} color="#1E7C74" title="Waktu kerja & upah" />
              <p className="mt-1 text-[0.93rem] text-ink-2">Dipakai untuk memperkirakan tanggal selesai pesanan dan menghitung Harga Adil.</p>
            </div>
            <RangeField label="Jam merajut per hari" show={`${hpd} jam`} name="hours_per_day" min={0.5} max={12} step={0.5} value={hpd} onChange={setHpd} />
            <RangeField label="Hari kerja per minggu" show={`${dpw} hari`} name="days_per_week" min={1} max={7} step={1} value={dpw} onChange={setDpw} />
            <RangeField label="Upah per jam" show={rupiah(wage)} name="hourly_wage" min={5000} max={50000} step={1000} value={wage} onChange={setWage} />
            <p className="rounded-[16px] bg-teal-soft/70 p-4 font-medium @2xl:col-span-3">
              Kapasitasmu {Math.round(hpd * dpw * 10) / 10} jam per minggu. Kalau semua terisi, upahmu sekitar {rupiah(hpd * dpw * wage * 4)} per bulan.
            </p>
          </section>

          {err && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
          <div className="flex justify-end">
            <button className="btn btn-primary" disabled={busy}>
              {busy ? <YarnLoader /> : "Simpan pengaturan toko"}
            </button>
          </div>
        </form>
      ) : (
        <p className="card mt-6 p-5 text-[0.93rem] text-ink-2">Profil toko dan jam kerja hanya bisa diubah pemilik toko atau tim yang diberi akses.</p>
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
        setMsg(r.ok ? { ok: true, text: "Kata sandi berhasil diganti." } : { ok: false, text: r.error });
        if (r.ok) {
          setOld("");
          setNew("");
        }
      }}
    >
      <p className="flex items-center gap-2 font-semibold">
        <KeyRound size={17} className="text-berry" /> Ganti kata sandi
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Kata sandi lama">
          <input type={show ? "text" : "password"} className="input" value={oldPw} onChange={(e) => setOld(e.target.value)} autoComplete="current-password" />
        </Field>
        <Field label="Kata sandi baru" hint="Minimal 8 karakter.">
          <input type={show ? "text" : "password"} className="input" value={newPw} onChange={(e) => setNew(e.target.value)} autoComplete="new-password" minLength={8} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShow((s) => !s)}>
          {show ? <EyeOff size={15} /> : <Eye size={15} />} {show ? "Sembunyikan" : "Tampilkan"}
        </button>
        <button className="btn btn-dark btn-sm ml-auto" disabled={busy || !oldPw || newPw.length < 8}>
          {busy ? <YarnLoader size={16} /> : "Ganti kata sandi"}
        </button>
      </div>
      {msg && <p role="status" className={cx("rounded-[12px] px-3.5 py-2.5 text-[0.92rem] font-medium", msg.ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>{msg.text}</p>}
    </form>
  );
}
