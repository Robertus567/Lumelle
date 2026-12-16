import { trMsg } from "./msg";
import { getLang } from "./i18n-server";
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { one } from "./db";
import type { Shop } from "./types";
import { can, normalizePerms, ALL_PERMS, type Access, type Perm, type Role } from "./perms";

const COOKIE = "lumelle_session";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production" && process.env.VERCEL) {
    console.warn("[lumelle] AUTH_SECRET belum diisi. Isi di Vercel > Settings > Environment Variables.");
  }
  return new TextEncoder().encode(s || "lumelle-dev-secret-ganti-di-produksi-0123456789");
}

export async function createSession(userId: string, kind: "o" | "m" = "o") {
  const token = await new SignJWT({ sub: userId, k: kind })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

type Session = { id: string; kind: "o" | "m" };

async function readSession(): Promise<Session | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (typeof payload.sub !== "string") return null;
    return { id: payload.sub, kind: payload.k === "m" ? "m" : "o" };
  } catch {
    return null;
  }
}

export type Actor = {
  role: Role;
  /** id pengguna (pemilik) atau id anggota tim (karyawan) */
  id: string;
  /** dipakai sebagai assignee_id di tugas: "owner" untuk pemilik */
  assigneeId: string;
  name: string;
  username: string;
  perms: Perm[];
  shop: Shop;
};

export async function getActor(): Promise<Actor | null> {
  const s = await readSession();
  if (!s) return null;
  if (s.kind === "o") {
    const shop = await one<Shop>("select * from shops where user_id = $1", [s.id]);
    if (!shop) return null;
    const u = await one<{ name: string; email: string }>("select name, email from users where id=$1", [s.id]);
    return { role: "owner", id: s.id, assigneeId: "owner", name: u?.name ?? "", username: u?.email ?? "", perms: ALL_PERMS, shop };
  }
  const m = await one<{ id: string; shop_id: string; name: string; username: string; perms: unknown; active: boolean }>(
    "select id, shop_id, name, username, perms, active from members where id=$1",
    [s.id]
  );
  if (!m || !m.active) return null;
  const shop = await one<Shop>("select * from shops where id = $1", [m.shop_id]);
  if (!shop) return null;
  return { role: "staff", id: m.id, assigneeId: m.id, name: m.name, username: m.username, perms: normalizePerms(m.perms), shop };
}

export const accessOf = (a: Actor): Access => ({ role: a.role, perms: a.perms });

export async function requireActor(): Promise<Actor> {
  const a = await getActor();
  if (!a) redirect("/masuk");
  return a;
}

/** Halaman: wajib punya salah satu akses; jika tidak, kembali ke Ringkasan. */
export async function requirePage(...perms: (Perm | "owner")[]): Promise<Actor> {
  const a = await requireActor();
  if (a.role === "owner") return a;
  if (perms.length && !perms.some((p) => p !== "owner" && can(accessOf(a), p))) redirect("/studio?akses=ditolak");
  return a;
}

/** Aksi server: kembalikan actor jika boleh, null jika tidak. */
export async function guard(...perms: (Perm | "owner")[]): Promise<Actor | null> {
  const a = await getActor();
  if (!a) return null;
  if (a.role === "owner") return a;
  if (perms.includes("owner")) return null;
  return perms.every((p) => can(accessOf(a), p as Perm)) ? a : null;
}

export const DENIED = { ok: false as const, error: "Kamu belum punya akses untuk ini. Minta pemilik toko membukanya di Kelola Pengguna." };
/** Pesan akses ditolak sesuai bahasa pengguna. */
export async function denied() {
  return { ok: false as const, error: trMsg(DENIED.error, await getLang()) };
}

export async function getShop(): Promise<Shop | null> {
  return (await getActor())?.shop ?? null;
}

/** Dipakai di halaman & server action studio: wajib login. */
export async function requireShop(): Promise<Shop> {
  return (await requireActor()).shop;
}
