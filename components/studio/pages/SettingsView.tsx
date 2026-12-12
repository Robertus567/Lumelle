"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Leaf } from "lucide-react";
import type { Shop } from "@/lib/types";
import { rupiah } from "@/lib/format";
import { updateShop } from "@/lib/actions/studio";
import { PageHeader, Field, YarnLoader, Badge, useToast } from "@/components/ui";

export function SettingsView({ shop, ai }: { shop: Shop; ai: { enabled: boolean; used: number; limit: number } }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [wage, setWage] = useState(shop.hourly_wage);
  const [hpd, setHpd] = useState(shop.hours_per_day);
  const [dpw, setDpw] = useState(shop.days_per_week);
  const router = useRouter();
  const toast = useToast();
  return (
    <div className="rise">
      <PageHeader eyebrow="Kursi santai" title="Pengaturan" desc="Data toko dipakai di website, sedangkan jam kerja dipakai Penjaga Kapasitas dan Pesanan Keroyokan." />
      <form
        className="grid gap-6"
        action={async (fd) => {
          setBusy(true);
          const r = await updateShop(fd);
          setBusy(false);
          if (!r.ok) return setErr(r.error);
          setErr("");
          toast("Pengaturan tersimpan");
          router.refresh();
        }}
      >
        <section className="card grid gap-5 p-6 @2xl:grid-cols-2">
          <h2 className="text-[1.2rem] font-semibold @2xl:col-span-2">Profil toko</h2>
          <Field label="Nama toko *"><input name="name" className="input" defaultValue={shop.name} required minLength={3} maxLength={60} /></Field>
          <Field label="Kota"><input name="city" className="input" defaultValue={shop.city} maxLength={60} placeholder="Semarang" /></Field>
          <Field label="Slogan singkat" className="@2xl:col-span-2"><input name="tagline" className="input" defaultValue={shop.tagline} maxLength={120} placeholder="Crochet bertema laut, dirajut tangan" /></Field>
          <Field label="Nomor WhatsApp" hint="Dipakai untuk tombol chat di website"><input name="whatsapp" className="input" inputMode="tel" defaultValue={shop.whatsapp} placeholder="0812xxxx" /></Field>
          <Field label="Instagram (tanpa @)"><input name="instagram" className="input" defaultValue={shop.instagram} placeholder="namatoko" /></Field>
        </section>

        <section className="card grid gap-5 p-6 @2xl:grid-cols-3">
          <div className="@2xl:col-span-3">
            <h2 className="text-[1.2rem] font-semibold">Waktu kerja & gaji</h2>
            <p className="mt-1 text-ink-2">Jujur saja. Angka ini menentukan tanggal selesai yang kamu janjikan ke pembeli.</p>
          </div>
          <Field label={`Jam merajut per hari: ${hpd}`}>
            <input name="hours_per_day" type="range" min={0.5} max={12} step={0.5} value={hpd} onChange={(e) => setHpd(Number(e.target.value))} className="w-full accent-[#24585A]" />
          </Field>
          <Field label={`Hari kerja per minggu: ${dpw}`}>
            <input name="days_per_week" type="range" min={1} max={7} value={dpw} onChange={(e) => setDpw(Number(e.target.value))} className="w-full accent-[#24585A]" />
          </Field>
          <Field label={`Gaji per jam: ${rupiah(wage)}`}>
            <input name="hourly_wage" type="range" min={5000} max={40000} step={1000} value={wage} onChange={(e) => setWage(Number(e.target.value))} className="w-full accent-[#C4523A]" />
          </Field>
          <p className="rounded-2xl bg-sea-soft/70 p-4 font-medium @2xl:col-span-3">
            Kapasitasmu {Math.round(hpd * dpw * 10) / 10} jam per minggu. Jika semua terisi, gajimu sekitar {rupiah(hpd * dpw * wage * 4)} per bulan.
          </p>
        </section>

        {err && <p role="alert" className="rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
        <div className="flex justify-end"><button className="btn btn-primary" disabled={busy}>{busy ? <YarnLoader /> : "Simpan pengaturan"}</button></div>
      </form>

      <section className="card mt-8 p-6">
        <h2 className="text-[1.2rem] font-semibold">Pemakaian AI hari ini</h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {ai.enabled ? <Badge tone="sea"><Sparkles size={15} />Gemini aktif</Badge> : <Badge tone="warn"><Leaf size={15} />Mode Hemat (kunci AI belum dipasang)</Badge>}
          <span className="text-ink-2 tabular">{ai.used} dari {ai.limit} panggilan</span>
        </div>
        <div className="mt-3 h-2.5 max-w-md overflow-hidden rounded-full bg-paper-2">
          <div className="h-full rounded-full bg-sea" style={{ width: `${Math.min(100, (ai.used / ai.limit) * 100)}%` }} />
        </div>
        <p className="mt-3 text-[0.9375rem] text-ink-2">Jawaban yang sama diambil dari simpanan sehingga tidak dihitung. Semua fitur tetap bisa dipakai tanpa AI.</p>
      </section>
    </div>
  );
}
