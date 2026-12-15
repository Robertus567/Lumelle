"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Pencil, Trash2, KeyRound, Eye, EyeOff, Shuffle, ShieldCheck, Phone, ListChecks, Copy, UserRound } from "lucide-react";
import type { MemberRow } from "@/lib/data";
import { FEATURE_PERMS, ALL_PERMS, DEFAULT_STAFF_PERMS, normalizePerms, type Perm } from "@/lib/perms";
import { saveMember, deleteMember } from "@/lib/actions/team";
import { PageHeader, HowTo, Empty, Modal, Field, Badge, Check2, YarnLoader, useToast, useConfirm, cx } from "@/components/ui";
import { Toggle } from "./ProductsView";

type Draft = { id?: string; name: string; username: string; password: string; title: string; phone: string; perms: Perm[]; active: boolean };

const PRESETS: { label: string; desc: string; perms: Perm[] }[] = [
  { label: "Pengrajin", desc: "Hanya melihat & menyelesaikan tugas", perms: DEFAULT_STAFF_PERMS },
  {
    label: "Admin pesanan",
    desc: "Mengurus pesanan, produk, stok",
    perms: ["pesanan.lihat", "pesanan.kelola", "pesanan.bayar", "produk.lihat", "produk.kelola", "persediaan.lihat", "persediaan.pakai", "persediaan.kulakan", "tugas.daftar", "tugas.atur", "website.ubah"],
  },
  { label: "Wakil pemilik", desc: "Semua fitur", perms: ALL_PERMS },
];

const randomPw = () => {
  const w = ["benang", "kain", "lilin", "pita", "kapas", "bunga", "mawar", "kancing"];
  return `${w[Math.floor(Math.random() * w.length)]}${Math.floor(1000 + Math.random() * 9000)}`;
};

export function UsersView({ members, stats, shopSlug }: { members: MemberRow[]; stats: Record<string, { open: number; done: number }>; shopSlug: string }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const router = useRouter();
  const toast = useToast();
  const [ask, confirmNode] = useConfirm();
  const total = ALL_PERMS.length;

  const remove = async (m: MemberRow) => {
    if (!(await ask(`Hapus akun ${m.name} (@${m.username})? Dia tidak bisa masuk lagi. Tugas yang belum selesai dilepas, riwayat yang sudah selesai tetap disimpan.`))) return;
    const r = await deleteMember(m.id);
    if (!r.ok) return toast(r.error, "bad");
    toast("Akun dihapus");
    router.refresh();
  };

  const add = () => setDraft({ name: "", username: "", password: randomPw(), title: "", phone: "", perms: DEFAULT_STAFF_PERMS, active: true });

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Loker tim"
        accent="#B5653A"
        title="Kelola Pengguna"
        desc="Buat akun untuk karyawan atau keluarga yang membantu, lalu centang fitur yang boleh mereka buka."
        action={
          <button className="btn btn-primary" onClick={add}>
            <UserPlus size={19} /> Tambah pengguna
          </button>
        }
      />
      <HowTo
        id="pengguna"
        steps={[
          <>Tekan <b>Tambah pengguna</b>, isi nama, <b>username</b>, dan <b>kata sandi</b>.</>,
          <>Centang fitur yang boleh dibuka. Fitur yang tidak dicentang <b>tidak muncul</b> di menu dan bendanya <b>terkunci</b> di ruang 3D.</>,
          <>Berikan username & kata sandi ke orangnya. Mereka masuk lewat halaman <b>Masuk</b> seperti biasa.</>,
        ]}
      />
      {members.length === 0 ? (
        <Empty
          title="Belum ada anggota tim"
          desc="Saat ini hanya kamu yang bisa masuk. Tambahkan akun supaya tim bisa ikut mengerjakan pesanan."
          action={
            <button className="btn btn-primary" onClick={add}>
              <UserPlus size={18} /> Tambah pengguna pertama
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-2 @6xl:grid-cols-3">
          {members.map((m) => {
            const st = stats[m.id] ?? { open: 0, done: 0 };
            return (
              <article key={m.id} className={cx("card flex min-w-0 flex-col p-5 [overflow-wrap:anywhere] max-[360px]:p-4", !m.active && "opacity-70")}>
                <div className="flex items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-grad text-[1.15rem] font-bold text-white">{m.name.slice(0, 1).toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold">{m.name}</h3>
                    <p className="truncate text-[0.9rem] text-ink-2">@{m.username}</p>
                  </div>
                  {m.active ? <Badge tone="teal">Aktif</Badge> : <Badge tone="warn">Nonaktif</Badge>}
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.88rem] text-ink-2">
                  {m.title && (
                    <span className="flex items-center gap-1.5">
                      <UserRound size={14} /> {m.title}
                    </span>
                  )}
                  {m.phone && (
                    <span className="flex items-center gap-1.5">
                      <Phone size={14} /> {m.phone}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <ListChecks size={14} /> {st.open} tugas berjalan · {st.done} selesai
                  </span>
                </div>
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[0.84rem] font-semibold text-ink-2">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck size={14} /> Akses
                    </span>
                    <span className="tabular">
                      {m.perms.length}/{total}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {FEATURE_PERMS.filter((f) => f.perms.some((p) => m.perms.includes(p.key))).map((f) => (
                      <span key={f.key} className="chip !min-h-[28px] !px-2.5 !text-[0.8rem]">
                        {f.label}
                      </span>
                    ))}
                    {m.perms.length === 0 && <span className="text-[0.85rem] text-ink-3">Belum ada fitur yang dibuka</span>}
                  </div>
                </div>
                <div className="mt-auto flex gap-2 pt-5">
                  <button className="btn btn-soft btn-sm flex-1" onClick={() => setDraft({ id: m.id, name: m.name, username: m.username, password: "", title: m.title, phone: m.phone, perms: m.perms, active: m.active })}>
                    <Pencil size={15} /> Ubah akses
                  </button>
                  <button className="btn btn-sm btn-icon text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label={`Hapus ${m.name}`} title="Hapus akun" onClick={() => remove(m)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? `Ubah ${draft.name}` : "Pengguna baru"} desc="Kolom bertanda * wajib diisi." wide="xl">
        {draft && (
          <MemberForm
            key={draft.id ?? "new"}
            initial={draft}
            shopSlug={shopSlug}
            onDone={(msg) => {
              setDraft(null);
              toast(msg);
              router.refresh();
            }}
          />
        )}
      </Modal>
      {confirmNode}
    </div>
  );
}

function MemberForm({ initial, shopSlug, onDone }: { initial: Draft; shopSlug: string; onDone: (msg: string) => void }) {
  const [d, setD] = useState(initial);
  const [show, setShow] = useState(!initial.id);
  const [userTouched, setUserTouched] = useState(!!initial.id);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const defs = FEATURE_PERMS.flatMap((f) => f.perms);

  const suggest = (name: string) =>
    `${name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "").slice(0, 14)}.${shopSlug.replace(/[^a-z0-9]/g, "").slice(0, 14)}`.replace(/^\./, "");

  const toggle = (p: Perm, on: boolean) => {
    if (on) set("perms", normalizePerms([...d.perms, p]));
    else {
      // Lepas juga izin yang bergantung pada izin ini
      const drop = new Set<Perm>([p]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const x of defs) if (x.needs && drop.has(x.needs) && !drop.has(x.key)) (drop.add(x.key), (changed = true));
      }
      set("perms", d.perms.filter((x) => !drop.has(x)));
    }
  };

  const submit = async () => {
    setBusy(true);
    setErr("");
    const r = await saveMember({ id: d.id, name: d.name, username: d.username, password: d.password || undefined, title: d.title, phone: d.phone, perms: d.perms, active: d.active });
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    onDone(d.id ? "Perubahan tersimpan" : `Akun @${d.username} dibuat. Berikan username & kata sandinya.`);
  };

  return (
    <div className="grid gap-6 @container lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className="grid content-start gap-4">
        <h3 className="flex items-center gap-2 font-semibold">
          <KeyRound size={17} className="text-berry" /> Data masuk
        </h3>
        <Field label="Nama lengkap" required>
          <input
            className="input"
            value={d.name}
            maxLength={60}
            placeholder="Sari Wulandari"
            onChange={(e) => {
              const v = e.target.value;
              setD((x) => ({ ...x, name: v, username: userTouched ? x.username : suggest(v.split(" ")[0] ?? "") }));
            }}
          />
        </Field>
        <Field label="Username" required hint="Huruf kecil, angka, titik, atau garis bawah. Dipakai untuk masuk.">
          <input
            className="input"
            value={d.username}
            maxLength={30}
            autoCapitalize="none"
            placeholder="sari.tokoku"
            onChange={(e) => {
              setUserTouched(true);
              set("username", e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ""));
            }}
          />
        </Field>
        <Field label={d.id ? "Kata sandi baru" : "Kata sandi"} required={!d.id} hint={d.id ? "Kosongkan kalau tidak ingin mengganti." : "Minimal 8 karakter."}>
          <div className="flex gap-2">
            <input className="input" aria-label={d.id ? "Kata sandi baru" : "Kata sandi"} type={show ? "text" : "password"} value={d.password} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" />
            <button type="button" className="btn btn-soft btn-icon shrink-0" onClick={() => setShow((s) => !s)} aria-label={show ? "Sembunyikan" : "Tampilkan"} title={show ? "Sembunyikan" : "Tampilkan"}>
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
            <button
              type="button"
              className="btn btn-soft btn-icon shrink-0"
              title="Buat kata sandi acak"
              aria-label="Buat kata sandi acak"
              onClick={() => {
                set("password", randomPw());
                setShow(true);
              }}
            >
              <Shuffle size={17} />
            </button>
          </div>
        </Field>
        {d.username && d.password && (
          <button
            type="button"
            className="flex items-center gap-2 rounded-[14px] bg-paper-2 px-3.5 py-2.5 text-left text-[0.88rem] text-ink-2 hover:bg-line/60"
            onClick={() => navigator.clipboard?.writeText(`Username: ${d.username}\nKata sandi: ${d.password}`)}
          >
            <Copy size={15} className="shrink-0" /> Salin username & kata sandi untuk dikirim ke orangnya
          </button>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Jabatan" hint="Mis. Pengrajin, Admin.">
            <input className="input" value={d.title} maxLength={40} onChange={(e) => set("title", e.target.value)} placeholder="Pengrajin" />
          </Field>
          <Field label="No. HP">
            <input className="input" inputMode="tel" value={d.phone} maxLength={20} onChange={(e) => set("phone", e.target.value)} placeholder="0812…" />
          </Field>
        </div>
        <Toggle checked={d.active} onChange={(v) => set("active", v)} label={d.active ? "Akun aktif (bisa masuk)" : "Akun nonaktif (tidak bisa masuk)"} />
      </section>

      <section className="grid content-start gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-semibold">
            <ShieldCheck size={17} className="text-teal" /> Fitur yang boleh dibuka
          </h3>
          <span className="text-[0.86rem] text-ink-3 tabular">
            {d.perms.length} dari {ALL_PERMS.length} dicentang
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.label} type="button" className="chip" title={p.desc} onClick={() => set("perms", normalizePerms(p.perms))}>
              {p.label}
            </button>
          ))}
          <button type="button" className="chip" onClick={() => set("perms", [])}>
            Kosongkan
          </button>
        </div>
        <div className="scroll-soft grid max-h-[52dvh] gap-3 overflow-y-auto pr-1">
          {FEATURE_PERMS.map((f) => {
            const on = f.perms.filter((p) => d.perms.includes(p.key)).length;
            return (
              <fieldset key={f.key} className="rounded-[16px] border border-line p-3">
                <legend className="sr-only">{f.label}</legend>
                <div className="flex items-start justify-between gap-2 px-2 pb-1">
                  <div>
                    <p className="font-semibold">{f.label}</p>
                    <p className="text-[0.84rem] text-ink-3">{f.desc}</p>
                  </div>
                  <button
                    type="button"
                    className="shrink-0 text-[0.84rem] font-semibold text-iris hover:underline"
                    onClick={() => (on === f.perms.length ? f.perms.forEach((p) => toggle(p.key, false)) : set("perms", normalizePerms([...d.perms, ...f.perms.map((p) => p.key)])))}
                  >
                    {on === f.perms.length ? "Lepas semua" : "Centang semua"}
                  </button>
                </div>
                {f.perms.map((p) => (
                  <Check2 key={p.key} checked={d.perms.includes(p.key)} onChange={(v) => toggle(p.key, v)} label={p.label} hint={p.hint} />
                ))}
              </fieldset>
            );
          })}
          <p className="rounded-[14px] bg-paper-2 px-3.5 py-3 text-[0.86rem] text-ink-2">
            Ringkasan & Pengaturan akun (ganti kata sandi, ukuran huruf) selalu bisa dibuka. <b>Kelola Pengguna</b> hanya untuk pemilik toko.
          </p>
        </div>
      </section>

      {err && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad lg:col-span-2">{err}</p>}
      <div className="flex justify-end gap-3 lg:col-span-2">
        <button className="btn btn-primary" disabled={busy || d.name.trim().length < 2 || d.username.length < 3 || (!d.id && d.password.length < 8)} onClick={submit}>
          {busy ? <YarnLoader /> : d.id ? "Simpan perubahan" : "Buat akun"}
        </button>
      </div>
    </div>
  );
}
