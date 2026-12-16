"use server";
import { getT, getLang } from "@/lib/i18n-server";
import { trMsg } from "../msg";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { one, q, newId } from "../db";
import { createSession, destroySession } from "../auth";
import { defaultSite } from "../blocks";
import { slugify } from "../format";

export type FormState = { error?: string; fields?: Record<string, string> } | undefined;

const RegisterSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 huruf").max(60),
  shop: z.string().trim().min(3, "Nama toko minimal 3 huruf").max(60),
  email: z.string().trim().toLowerCase().email("Format email belum benar"),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(100),
});

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const t = await getT();
  const raw = Object.fromEntries(fd) as Record<string, string>;
  const parsed = RegisterSchema.safeParse(raw);
  const fields = { name: raw.name ?? "", shop: raw.shop ?? "", email: raw.email ?? "" };
  if (!parsed.success) return { error: trMsg(parsed.error.issues[0].message, t.lang), fields };
  const { name, shop, email, password } = parsed.data;
  if (await one("select 1 from users where email = $1", [email])) {
    return { error: t("Email ini sudah terdaftar. Coba masuk saja.", "This email is already registered. Try signing in instead."), fields };
  }
  let base = slugify(shop) || "toko";
  if (["studio", "admin", "masuk", "daftar", "api", "jelajah"].includes(base)) base = `toko-${base}`;
  let slug = base;
  for (let i = 2; await one("select 1 from shops where slug = $1", [slug]); i++) slug = `${base}-${i}`;
  const uid = newId();
  await q("insert into users (id, email, name, password_hash) values ($1,$2,$3,$4)", [
    uid,
    email,
    name,
    await bcrypt.hash(password, 10),
  ]);
  await q("insert into shops (id, user_id, name, slug, site) values ($1,$2,$3,$4,$5::text::jsonb)", [
    newId(),
    uid,
    shop,
    slug,
    JSON.stringify(((d) => ({ nav: d[0], pages: [{ id: "home", name: t("Beranda", "Home"), path: "", desc: "", blocks: d.slice(1) }] }))(defaultSite(t.lang))),
  ]);
  await createSession(uid);
  redirect("/studio?baru=1");
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const t = await getT();
  const ident = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!ident || !password) return { error: t("Isi email/username dan kata sandi.", "Enter your email/username and password."), fields: { email: ident } };
  if (ident.includes("@")) {
    const user = await one<{ id: string; password_hash: string }>("select id, password_hash from users where email = $1", [ident]);
    if (user && (await bcrypt.compare(password, user.password_hash))) {
      await createSession(user.id, "o");
      redirect("/studio");
    }
    return { error: t("Email atau kata sandi tidak cocok.", "Email or password doesn't match."), fields: { email: ident } };
  }
  const m = await one<{ id: string; password_hash: string; active: boolean }>(
    "select id, password_hash, active from members where username = $1",
    [ident]
  );
  if (m && (await bcrypt.compare(password, m.password_hash))) {
    if (!m.active) return { error: t("Akun ini sedang dinonaktifkan oleh pemilik toko.", "This account has been deactivated by the shop owner."), fields: { email: ident } };
    await createSession(m.id, "m");
    redirect("/studio");
  }
  return { error: t("Username atau kata sandi tidak cocok.", "Username or password doesn't match."), fields: { email: ident } };
}

/* ================= Ruang coba (demo pribadi per pengunjung) ================= */
const TRY_DOMAIN = "coba.lumelle.id";
const TRY_COOKIE = "lumelle_coba";

/**
 * Setiap pengunjung mendapat salinan toko contoh sendiri, jadi bebas menambah, mengubah,
 * dan menghapus tanpa mengganggu pengunjung lain. Salinan lama dihapus otomatis setelah 2 hari.
 */
async function ensureSandbox(): Promise<{ ownerId: string; staffId: string | null } | null> {
  const jar = await cookies();
  const lang = await getLang();
  const prev = jar.get(TRY_COOKIE)?.value;
  if (prev) {
    const r = await one<{ uid: string; mid: string | null }>(
      `select u.id as uid, (select m.id from members m where m.shop_id = s.id and m.username like 'sari.%' limit 1) as mid
         from users u join shops s on s.user_id = u.id
        where u.id = $1 and u.email like $2`,
      [prev, `${lang === "en" ? "tamu-en-" : "tamu-%"}%@${TRY_DOMAIN}`]
    );
    // toko contoh dibuat dalam bahasa yang sedang dipakai; ganti bahasa = salinan baru
    if (r && (lang === "en") === (await one<{ e: string }>("select email as e from users where id=$1", [r.uid]))!.e.startsWith("tamu-en-")) return { ownerId: r.uid, staffId: r.mid };
  }
  try {
    await q("delete from users where email like $1 and created_at < now() - interval '2 days'", [`%@${TRY_DOMAIN}`]);
    const busy = await one<{ n: number }>("select count(*)::int as n from users where email like $1 and created_at > now() - interval '1 hour'", [`%@${TRY_DOMAIN}`]);
    if ((busy?.n ?? 0) > 300) return null; // terlalu ramai: pakai toko demo bersama
    const suffix = newId().replace(/-/g, "").slice(0, 10);
    const { seedKaitKasih } = await import("../seed");
    const hash = bcrypt.hashSync(newId(), 6); // kata sandi acak, tidak dipakai untuk masuk
    const r = await seedKaitKasih((t, p) => q(t, p), {
      hash,
      email: `tamu-${lang === "en" ? "en-" : ""}${suffix}@${TRY_DOMAIN}`,
      slug: `coba-${suffix}`,
      published: true,
      suffix: `coba${suffix}`,
      lang,
    });
    jar.set(TRY_COOKIE, r.userId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 2 });
    return { ownerId: r.userId, staffId: r.staffId };
  } catch (e) {
    console.error("[lumelle] gagal menyiapkan ruang coba", e);
    return null;
  }
}

const SAFE_NEXT = /^\/studio(\/[a-z]+)?$/;

/** Masuk ke ruang coba. form: as = "o" (pemilik) | "m" (karyawan), next = /studio/... */
export async function startDemo(fd?: FormData) {
  const as = fd?.get("as") === "m" ? "m" : "o";
  const nextRaw = String(fd?.get("next") ?? "/studio");
  const next = SAFE_NEXT.test(nextRaw) ? nextRaw : "/studio";
  const box = await ensureSandbox();
  if (box) {
    if (as === "m" && box.staffId) await createSession(box.staffId, "m");
    else await createSession(box.ownerId, "o");
    redirect(next);
  }
  // Cadangan: toko demo bersama
  if (as === "m") {
    const m = await one<{ id: string }>("select id from members where username = 'sari.looma'");
    if (m) {
      await createSession(m.id, "m");
      redirect(next);
    }
  }
  const user = await one<{ id: string }>("select id from users where email = 'demo@lumelle.id'");
  if (!user) redirect("/daftar");
  await createSession(user.id, "o");
  redirect(next);
}

export async function loginDemo(fd?: FormData) {
  const f = fd ?? new FormData();
  f.set("as", "o");
  await startDemo(f);
}

/** Masuk sebagai karyawan contoh (akses terbatas) untuk melihat perbedaan tampilan. */
export async function loginDemoStaff(fd?: FormData) {
  const f = fd ?? new FormData();
  f.set("as", "m");
  await startDemo(f);
}

/** Keluar dari ruang coba dan kembali ke beranda (salinan tetap disimpan 2 hari). */
export async function leaveDemo() {
  await destroySession();
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
