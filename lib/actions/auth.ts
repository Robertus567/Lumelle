"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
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
  const raw = Object.fromEntries(fd) as Record<string, string>;
  const parsed = RegisterSchema.safeParse(raw);
  const fields = { name: raw.name ?? "", shop: raw.shop ?? "", email: raw.email ?? "" };
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const { name, shop, email, password } = parsed.data;
  if (await one("select 1 from users where email = $1", [email])) {
    return { error: "Email ini sudah terdaftar. Coba masuk saja.", fields };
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
  await q("insert into shops (id, user_id, name, slug, site) values ($1,$2,$3,$4,$5::jsonb)", [
    newId(),
    uid,
    shop,
    slug,
    JSON.stringify(defaultSite()),
  ]);
  await createSession(uid);
  redirect("/studio?baru=1");
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const user = await one<{ id: string; password_hash: string }>("select id, password_hash from users where email = $1", [
    email,
  ]);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return { error: "Email atau kata sandi tidak cocok.", fields: { email } };
  }
  await createSession(user.id);
  redirect("/studio");
}

export async function loginDemo() {
  const user = await one<{ id: string }>("select id from users where email = 'demo@lumelle.id'");
  if (!user) redirect("/daftar");
  await createSession(user.id);
  redirect("/studio");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
