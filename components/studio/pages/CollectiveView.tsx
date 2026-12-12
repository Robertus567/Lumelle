"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Users, Plus, KeyRound, Copy, Split, CheckCircle2, Clock3, Crown } from "lucide-react";
import type { CollectiveView as CV } from "@/lib/data";
import { rupiah, tanggal, hours, isoDate } from "@/lib/format";
import { createCollective, joinCollective, previewSplit, createGroupOrder } from "@/lib/actions/studio";
import { PageHeader, Empty, Modal, Field, Badge, YarnLoader, useToast, cx } from "@/components/ui";

const COLORS = ["#C4523A", "#24585A", "#D39A35", "#6D5598", "#B84466", "#2A6FB0"];

type Preview = { allocations: { shop_id: string; name: string; quantity: number; capacityUnits: number }[]; shortfall: number };

export function CollectiveView({ shopId, collectives }: { shopId: string; collectives: CV[] }) {
  const [mode, setMode] = useState<"" | "create" | "join">("");
  const [val, setVal] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [orderFor, setOrderFor] = useState<CV | null>(null);
  const router = useRouter();
  const toast = useToast();

  const submit = async () => {
    setBusy(true);
    const r = mode === "create" ? await createCollective(val) : await joinCollective(val);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setMode("");
    setVal("");
    setErr("");
    toast(mode === "create" ? "Kolektif dibuat. Bagikan kodenya ke teman merajut." : "Berhasil bergabung");
    router.refresh();
  };

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Meja rajut bersama"
        title="Kolektif"
        desc="Gabung dengan pengrajin sekitar. Pesanan ratusan buah dibagi otomatis sesuai sisa waktu tiap anggota, jadi tidak ada yang kewalahan."
        action={
          <>
            <button className="btn btn-ghost" onClick={() => setMode("join")}><KeyRound size={18} /> Gabung pakai kode</button>
            <button className="btn btn-primary" onClick={() => setMode("create")}><Plus size={19} /> Buat kolektif</button>
          </>
        }
      />
      {collectives.length === 0 ? (
        <Empty
          title="Belum ada kolektif"
          desc="Ajak tetangga atau teman sesama perajut. Satu orang membuat kolektif, yang lain bergabung dengan kode undangan."
          art={<Users size={48} />}
        />
      ) : (
        <div className="grid gap-8">
          {collectives.map((c) => (
            <section key={c.id} className="card overflow-hidden">
              <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-paper-2/50 p-6">
                <div>
                  <h2 className="font-display text-[1.6rem] font-semibold">{c.name}</h2>
                  <p className="mt-1 text-ink-2">{c.members.length} anggota</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      navigator.clipboard?.writeText(c.code);
                      toast(`Kode ${c.code} disalin`);
                    }}
                  >
                    <Copy size={16} /> Kode {c.code}
                  </button>
                  <button className="btn btn-dark btn-sm" onClick={() => setOrderFor(c)}><Split size={16} /> Bagi pesanan besar</button>
                </div>
              </header>
              <div className="grid gap-6 p-6 @4xl:grid-cols-[1fr_1.5fr]">
                <div>
                  <h3 className="mb-3 font-semibold">Anggota & beban kerja</h3>
                  <ul className="grid gap-3">
                    {c.members.map((m, i) => {
                      const cap = m.hours_per_day * m.days_per_week;
                      const pct = Math.min(100, Math.round((m.load / Math.max(1, cap)) * 100));
                      return (
                        <li key={m.shop_id} className="rounded-2xl border border-line p-4">
                          <div className="flex items-center justify-between gap-2">
                            <p className="flex items-center gap-2 font-semibold">
                              <span className="h-3 w-3 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                              {m.name}
                              {m.shop_id === shopId && <Badge>kamu</Badge>}
                              {m.shop_id === c.owner_shop_id && <Crown size={15} className="text-mustard" aria-label="Pembuat kolektif" />}
                            </p>
                            <span className="text-[0.9375rem] text-ink-2">{m.city}</span>
                          </div>
                          <div className="mt-3 flex items-center gap-3">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper-2"><div className={cx("h-full rounded-full", pct > 100 ? "bg-bad" : "bg-sea")} style={{ width: `${pct}%` }} /></div>
                            <span className="text-[0.9375rem] text-ink-2 tabular">{hours(m.load)} / {hours(cap)} mgg</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div>
                  <h3 className="mb-3 font-semibold">Pesanan keroyokan</h3>
                  {c.orders.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-line-2 p-6 text-ink-2">Belum ada. Saat menerima pesanan yang terlalu besar untuk dikerjakan sendiri, tekan “Bagi pesanan besar”.</p>
                  ) : (
                    <div className="grid gap-4">
                      {c.orders.map((o) => {
                        const done = o.allocations.filter((a) => a.status === "diserahkan").reduce((s, a) => s + a.quantity, 0);
                        return (
                          <article key={o.id} className="rounded-2xl border border-line p-5">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="text-[1.08rem] font-semibold">{o.title}</p>
                                <p className="text-[0.9375rem] text-ink-2">{o.client_name} · koordinator {o.coordinator}</p>
                              </div>
                              <Badge tone="coral">Tenggat {tanggal(o.due_date)}</Badge>
                            </div>
                            {/* Batang pembagian */}
                            <div className="mt-4 flex h-4 overflow-hidden rounded-full bg-paper-2" role="img" aria-label="Pembagian jumlah per anggota">
                              {o.allocations.map((a) => {
                                const idx = c.members.findIndex((m) => m.shop_id === a.shop_id);
                                return <div key={a.id} className="h-full border-r-2 border-card last:border-r-0" style={{ width: `${(a.quantity / o.quantity) * 100}%`, background: COLORS[idx % COLORS.length], opacity: a.status === "diserahkan" ? 1 : 0.55 }} />;
                              })}
                            </div>
                            <ul className="mt-4 grid gap-2">
                              {o.allocations.map((a) => (
                                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 text-[0.98rem]">
                                  <span className="flex items-center gap-2 font-medium">
                                    {a.status === "diserahkan" ? <CheckCircle2 size={17} className="text-ok" /> : <Clock3 size={17} className="text-warn" />}
                                    {a.name}
                                  </span>
                                  <span className="text-ink-2 tabular">{a.quantity} pcs · {rupiah(a.quantity * o.unit_price)}</span>
                                </li>
                              ))}
                            </ul>
                            <p className="mt-4 text-[0.9375rem] text-ink-2">
                              {done} dari {o.quantity} pcs sudah diserahkan ke koordinator. Status ikut berubah saat anggota memindahkan kartunya ke “Siap kirim”.
                            </p>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

      <Modal open={!!mode} onClose={() => setMode("")} title={mode === "create" ? "Buat kolektif" : "Gabung kolektif"} desc={mode === "create" ? "Kamu akan mendapat kode undangan untuk dibagikan." : "Minta kode undangan ke pembuat kolektif."}>
        <Field label={mode === "create" ? "Nama kolektif" : "Kode undangan"}>
          <input className="input" value={val} onChange={(e) => setVal(e.target.value)} placeholder={mode === "create" ? "Kolektif Rajut Tembalang" : "RAJUT-7Q2"} />
        </Field>
        {err && <p role="alert" className="mt-4 rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
        <div className="mt-6 flex justify-end"><button className="btn btn-primary" disabled={busy || val.trim().length < 3} onClick={submit}>{busy ? <YarnLoader /> : mode === "create" ? "Buat" : "Gabung"}</button></div>
      </Modal>

      <GroupOrderModal collective={orderFor} onClose={() => setOrderFor(null)} />
    </div>
  );
}

function GroupOrderModal({ collective, onClose }: { collective: CV | null; onClose: () => void }) {
  const in3w = new Date();
  in3w.setDate(in3w.getDate() + 21);
  const [f, setF] = useState({ title: "", client: "", quantity: "100", unitPrice: "22000", hoursPerUnit: "1", due: isoDate(in3w) });
  const [preview, setPreview] = useState<Preview | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const toast = useToast();
  const set = (k: keyof typeof f, v: string) => {
    setF((x) => ({ ...x, [k]: v }));
    setPreview(null);
  };
  if (!collective) return null;
  const members = collective.members;

  const calc = async () => {
    setBusy(true);
    const r = await previewSplit(collective.id, Number(f.quantity), Number(f.hoursPerUnit.replace(",", ".")), f.due);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setErr("");
    setPreview(r);
  };
  const create = async () => {
    setBusy(true);
    const r = await createGroupOrder({
      collectiveId: collective.id,
      title: f.title,
      client: f.client,
      quantity: Number(f.quantity),
      unitPrice: Number(f.unitPrice),
      hoursPerUnit: Number(f.hoursPerUnit.replace(",", ".")),
      due: f.due,
    });
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    toast("Pesanan dibagi. Kartu masuk ke papan pesanan tiap anggota.");
    onClose();
    router.refresh();
  };

  return (
    <Modal open onClose={onClose} title="Bagi pesanan besar" desc={`Dibagi ke ${members.length} anggota ${collective.name} berdasarkan sisa waktu kerja sampai tenggat.`} wide>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nama pesanan *" className="sm:col-span-2"><input className="input" value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Gantungan kunci ikan untuk suvenir" /></Field>
        <Field label="Pemesan"><input className="input" value={f.client} onChange={(e) => set("client", e.target.value)} placeholder="Panitia seminar" /></Field>
        <Field label="Tenggat"><input className="input" type="date" value={f.due} onChange={(e) => set("due", e.target.value)} /></Field>
        <Field label="Jumlah (pcs)"><input className="input tabular" inputMode="numeric" value={f.quantity} onChange={(e) => set("quantity", e.target.value.replace(/[^0-9]/g, ""))} /></Field>
        <Field label="Harga per pcs (Rp)"><input className="input tabular" inputMode="numeric" value={f.unitPrice} onChange={(e) => set("unitPrice", e.target.value.replace(/[^0-9]/g, ""))} /></Field>
        <Field label="Jam kerja per pcs" hint="Dari Harga Adil atau perkiraanmu"><input className="input tabular" inputMode="decimal" value={f.hoursPerUnit} onChange={(e) => set("hoursPerUnit", e.target.value)} /></Field>
        <div className="flex items-end"><button className="btn btn-dark w-full" disabled={busy} onClick={calc}>{busy && !preview ? <YarnLoader /> : <><Split size={18} /> Hitung pembagian</>}</button></div>
      </div>

      {preview && (
        <section className="mt-7 rounded-3xl border border-line bg-paper-2/50 p-5">
          <h3 className="font-semibold">Usulan pembagian</h3>
          <ul className="mt-4 grid gap-3">
            {preview.allocations.map((a) => {
              const idx = members.findIndex((m) => m.shop_id === a.shop_id);
              return (
                <li key={a.shop_id}>
                  <div className="flex justify-between gap-3 text-[0.98rem]">
                    <span className="flex items-center gap-2 font-semibold"><span className="h-3 w-3 rounded-full" style={{ background: COLORS[idx % COLORS.length] }} />{a.name}</span>
                    <span className="tabular">
                      <strong>{a.quantity} pcs</strong> <span className="text-ink-2">· {rupiah(a.quantity * Number(f.unitPrice))} · mampu {a.capacityUnits}</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-card">
                    <div className="h-full rounded-full" style={{ width: `${(a.quantity / Math.max(1, Number(f.quantity))) * 100}%`, background: COLORS[idx % COLORS.length] }} />
                  </div>
                </li>
              );
            })}
          </ul>
          {preview.shortfall > 0 ? (
            <p className="mt-4 rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad">Kapasitas kurang {preview.shortfall} pcs. Mundurkan tenggat atau kurangi jumlah.</p>
          ) : (
            <p className="mt-4 text-ink-2">Total {rupiah(Number(f.quantity) * Number(f.unitPrice))}. Setiap anggota menerima bayaran sesuai porsinya.</p>
          )}
        </section>
      )}
      {err && <p role="alert" className="mt-4 rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
      <div className="mt-6 flex justify-end">
        <button className="btn btn-primary" disabled={!preview || preview.shortfall > 0 || busy || f.title.trim().length < 3} onClick={create}>
          {busy && preview ? <YarnLoader /> : "Bagikan ke anggota"}
        </button>
      </div>
    </Modal>
  );
}
