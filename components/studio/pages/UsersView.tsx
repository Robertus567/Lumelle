"use client";
import { useT } from "@/components/common/Lang";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Pencil, Trash2, KeyRound, Eye, EyeOff, Shuffle, ShieldCheck, Phone, ListChecks, Copy, UserRound } from "lucide-react";
import type { MemberRow } from "@/lib/data";
import { FEATURE_PERMS, ALL_PERMS, DEFAULT_STAFF_PERMS, normalizePerms, permText, type Perm } from "@/lib/perms";
import type { Pair } from "@/lib/i18n";
import { saveMember, deleteMember } from "@/lib/actions/team";
import { PageHeader, HowTo, Empty, Modal, Field, Badge, Check2, YarnLoader, useToast, useConfirm, cx } from "@/components/ui";
import { Toggle } from "./ProductsView";

type Draft = { id?: string; name: string; username: string; password: string; title: string; phone: string; perms: Perm[]; active: boolean };

const PRESETS: { label: Pair; desc: Pair; perms: Perm[] }[] = [
  { label: ["Pengrajin", "Maker"], desc: ["Hanya melihat & menyelesaikan tugas", "Only sees & completes tasks"], perms: DEFAULT_STAFF_PERMS },
  {
    label: ["Admin pesanan", "Order admin"],
    desc: ["Mengurus pesanan, produk, stok", "Handles orders, products, stock"],
    perms: ["pesanan.lihat", "pesanan.kelola", "pesanan.bayar", "produk.lihat", "produk.kelola", "persediaan.lihat", "persediaan.pakai", "persediaan.kulakan", "tugas.daftar", "tugas.atur", "website.ubah"],
  },
  { label: ["Wakil pemilik", "Deputy owner"], desc: ["Semua fitur", "All features"], perms: ALL_PERMS },
];

const randomPw = () => {
  const w = ["benang", "kain", "lilin", "pita", "kapas", "bunga", "mawar", "kancing"];
  return `${w[Math.floor(Math.random() * w.length)]}${Math.floor(1000 + Math.random() * 9000)}`;
};

export function UsersView({ members, stats, shopSlug }: { members: MemberRow[]; stats: Record<string, { open: number; done: number }>; shopSlug: string }) {
  const t = useT();
  const [draft, setDraft] = useState<Draft | null>(null);
  const router = useRouter();
  const toast = useToast();
  const [ask, confirmNode] = useConfirm();
  const total = ALL_PERMS.length;

  const remove = async (m: MemberRow) => {
    if (!(await ask(t(`Hapus akun ${m.name} (@${m.username})? Dia tidak bisa masuk lagi. Tugas yang belum selesai dilepas, riwayat yang sudah selesai tetap disimpan.`, `Delete the account ${m.name} (@${m.username})? They will no longer be able to sign in. Unfinished tasks are released; completed history is kept.`)))) return;
    const r = await deleteMember(m.id);
    if (!r.ok) return toast(r.error, "bad");
    toast(t("Akun dihapus", "Account deleted"));
    router.refresh();
  };

  const add = () => setDraft({ name: "", username: "", password: randomPw(), title: "", phone: "", perms: DEFAULT_STAFF_PERMS, active: true });

  return (
    <div className="rise">
      <PageHeader
        eyebrow={t("Loker tim", "Team locker")}
        accent="#B5653A"
        title={t("Kelola Pengguna", "Manage Users")}
        desc={t("Buat akun untuk karyawan atau keluarga yang membantu, lalu centang fitur yang boleh mereka buka.", "Create accounts for employees or family who help out, then tick the features they may open.")}
        action={
          <button className="btn btn-primary" onClick={add}>
            <UserPlus size={19} />{t(" Tambah pengguna", " Add user")}
          </button>
        }
      />
      <HowTo
        id="pengguna"
        steps={[
          <>{t("Tekan ", "Press ")}<b>{t("Tambah pengguna", "Add user")}</b>{t(", isi nama, ", ", fill in the name, ")}<b>{t("username", "username")}</b>{t(", dan ", ", and ")}<b>{t("kata sandi", "password")}</b>.</>,
          <>{t("Centang fitur yang boleh dibuka. Fitur yang tidak dicentang ", "Tick the features they may open. Unticked features ")}<b>{t("tidak muncul", "don't appear")}</b>{t(" di menu dan bendanya ", " in the menu and their objects are ")}<b>{t("terkunci", "locked")}</b>{t(" di ruang 3D.", " in the 3D room.")}</>,
          <>{t("Berikan username & kata sandi ke orangnya. Mereka masuk lewat halaman ", "Give the username & password to the person. They sign in through the ")}<b>{t("Masuk", "Sign in")}</b>{t(" seperti biasa.", " page as usual.")}</>,
        ]}
      />
      {members.length === 0 ? (
        <Empty
          title={t("Belum ada anggota tim", "No team members yet")}
          desc={t("Saat ini hanya kamu yang bisa masuk. Tambahkan akun supaya tim bisa ikut mengerjakan pesanan.", "Right now only you can sign in. Add accounts so your team can help work on orders.")}
          action={
            <button className="btn btn-primary" onClick={add}>
              <UserPlus size={18} />{t(" Tambah pengguna pertama", " Add the first user")}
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
                  {m.active ? <Badge tone="teal">{t("Aktif", "Active")}</Badge> : <Badge tone="warn">{t("Nonaktif", "Inactive")}</Badge>}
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
                    <ListChecks size={14} /> {st.open}{t(" tugas berjalan · ", " tasks in progress · ")}{st.done}{t(" selesai", " done")}
                  </span>
                </div>
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[0.84rem] font-semibold text-ink-2">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck size={14} />{t(" Akses", " Access")}
                    </span>
                    <span className="tabular">
                      {m.perms.length}/{total}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {FEATURE_PERMS.filter((f) => f.perms.some((p) => m.perms.includes(p.key))).map((f) => (
                      <span key={f.key} className="chip !min-h-[28px] !px-2.5 !text-[0.8rem]">
                        {permText(f.label, t.lang)}
                      </span>
                    ))}
                    {m.perms.length === 0 && <span className="text-[0.85rem] text-ink-3">{t("Belum ada fitur yang dibuka", "No features opened yet")}</span>}
                  </div>
                </div>
                <div className="mt-auto flex gap-2 pt-5">
                  <button className="btn btn-soft btn-sm flex-1" onClick={() => setDraft({ id: m.id, name: m.name, username: m.username, password: "", title: m.title, phone: m.phone, perms: m.perms, active: m.active })}>
                    <Pencil size={15} />{t(" Ubah akses", " Edit access")}
                  </button>
                  <button className="btn btn-sm btn-icon text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label={t(`Hapus ${m.name}`, `Delete ${m.name}`)} title={t("Hapus akun", "Delete account")} onClick={() => remove(m)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? t(`Ubah ${draft.name}`, `Edit ${draft.name}`) : t("Pengguna baru", "New user")} desc={t("Kolom bertanda * wajib diisi.", "Fields marked * are required.")} wide="xl">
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
  const t = useT();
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
    onDone(d.id ? t("Perubahan tersimpan", "Changes saved") : t(`Akun @${d.username} dibuat. Berikan username & kata sandinya.`, `Account @${d.username} created. Give them the username & password.`));
  };

  return (
    <div className="grid gap-6 @container lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className="grid content-start gap-4">
        <h3 className="flex items-center gap-2 font-semibold">
          <KeyRound size={17} className="text-berry" />{t(" Data masuk", " Sign-in details")}
        </h3>
        <Field label={t("Nama lengkap", "Full name")} required>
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
        <Field label={t("Username", "Username")} required hint={t("Huruf kecil, angka, titik, atau garis bawah. Dipakai untuk masuk.", "Lowercase letters, numbers, dots, or underscores. Used to sign in.")}>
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
        <Field label={d.id ? t("Kata sandi baru", "New password") : t("Kata sandi", "Password")} required={!d.id} hint={d.id ? t("Kosongkan kalau tidak ingin mengganti.", "Leave empty if you don't want to change it.") : t("Minimal 8 karakter.", "At least 8 characters.")}>
          <div className="flex gap-2">
            <input className="input" aria-label={d.id ? t("Kata sandi baru", "New password") : t("Kata sandi", "Password")} type={show ? "text" : "password"} value={d.password} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" />
            <button type="button" className="btn btn-soft btn-icon shrink-0" onClick={() => setShow((s) => !s)} aria-label={show ? t("Sembunyikan", "Hide") : t("Tampilkan", "Show")} title={show ? t("Sembunyikan", "Hide") : t("Tampilkan", "Show")}>
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
            <button
              type="button"
              className="btn btn-soft btn-icon shrink-0"
              title={t("Buat kata sandi acak", "Generate a random password")}
              aria-label={t("Buat kata sandi acak", "Generate a random password")}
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
            onClick={() => navigator.clipboard?.writeText(t(`Username: ${d.username}\nKata sandi: ${d.password}`, `Username: ${d.username}\nPassword: ${d.password}`))}
          >
            <Copy size={15} className="shrink-0" />{t(" Salin username & kata sandi untuk dikirim ke orangnya", " Copy the username & password to send to them")}
          </button>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Jabatan", "Job title")} hint={t("Mis. Pengrajin, Admin.", "E.g. Maker, Admin.")}>
            <input className="input" value={d.title} maxLength={40} onChange={(e) => set("title", e.target.value)} placeholder={t("Pengrajin", "Maker")} />
          </Field>
          <Field label={t("No. HP", "Phone no.")}>
            <input className="input" inputMode="tel" value={d.phone} maxLength={20} onChange={(e) => set("phone", e.target.value)} placeholder="0812…" />
          </Field>
        </div>
        <Toggle checked={d.active} onChange={(v) => set("active", v)} label={d.active ? t("Akun aktif (bisa masuk)", "Account active (can sign in)") : t("Akun nonaktif (tidak bisa masuk)", "Account inactive (cannot sign in)")} />
      </section>

      <section className="grid content-start gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-semibold">
            <ShieldCheck size={17} className="text-teal" />{t(" Fitur yang boleh dibuka", " Features they may open")}
          </h3>
          <span className="text-[0.86rem] text-ink-3 tabular">
            {d.perms.length}{t(" dari ", " of ")}{ALL_PERMS.length}{t(" dicentang", " ticked")}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.label[0]} type="button" className="chip" title={t.p(p.desc)} onClick={() => set("perms", normalizePerms(p.perms))}>
              {t.p(p.label)}
            </button>
          ))}
          <button type="button" className="chip" onClick={() => set("perms", [])}>
            {t("Kosongkan", "Clear")}
          </button>
        </div>
        <div className="scroll-soft grid max-h-[52dvh] gap-3 overflow-y-auto pr-1">
          {FEATURE_PERMS.map((f) => {
            const on = f.perms.filter((p) => d.perms.includes(p.key)).length;
            return (
              <fieldset key={f.key} className="rounded-[16px] border border-line p-3">
                <legend className="sr-only">{permText(f.label, t.lang)}</legend>
                <div className="flex items-start justify-between gap-2 px-2 pb-1">
                  <div>
                    <p className="font-semibold">{permText(f.label, t.lang)}</p>
                    <p className="text-[0.84rem] text-ink-3">{permText(f.desc, t.lang)}</p>
                  </div>
                  <button
                    type="button"
                    className="shrink-0 text-[0.84rem] font-semibold text-iris hover:underline"
                    onClick={() => (on === f.perms.length ? f.perms.forEach((p) => toggle(p.key, false)) : set("perms", normalizePerms([...d.perms, ...f.perms.map((p) => p.key)])))}
                  >
                    {on === f.perms.length ? t("Lepas semua", "Untick all") : t("Centang semua", "Tick all")}
                  </button>
                </div>
                {f.perms.map((p) => (
                  <Check2 key={p.key} checked={d.perms.includes(p.key)} onChange={(v) => toggle(p.key, v)} label={permText(p.label, t.lang)} hint={p.hint && permText(p.hint, t.lang)} />
                ))}
              </fieldset>
            );
          })}
          <p className="rounded-[14px] bg-paper-2 px-3.5 py-3 text-[0.86rem] text-ink-2">
            {t("Ringkasan & Pengaturan akun (ganti kata sandi, ukuran huruf) selalu bisa dibuka. ", "Overview & Account settings (change password, text size) are always available. ")}<b>{t("Kelola Pengguna", "Manage Users")}</b>{t(" hanya untuk pemilik toko.", " is only for the shop owner.")}
          </p>
        </div>
      </section>

      {err && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad lg:col-span-2">{err}</p>}
      <div className="flex justify-end gap-3 lg:col-span-2">
        <button className="btn btn-primary" disabled={busy || d.name.trim().length < 2 || d.username.length < 3 || (!d.id && d.password.length < 8)} onClick={submit}>
          {busy ? <YarnLoader /> : d.id ? t("Simpan perubahan", "Save changes") : t("Buat akun", "Create account")}
        </button>
      </div>
    </div>
  );
}
