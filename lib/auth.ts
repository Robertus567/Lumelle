import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { one } from "./db";
import type { Shop } from "./types";

const COOKIE = "lumelle_session";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production" && process.env.VERCEL) {
    console.warn("[lumelle] AUTH_SECRET belum diisi. Isi di Vercel > Settings > Environment Variables.");
  }
  return new TextEncoder().encode(s || "lumelle-dev-secret-ganti-di-produksi-0123456789");
}

export async function createSession(userId: string) {
  const token = await new SignJWT({ sub: userId })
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

export async function getUserId(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export async function getShop(): Promise<Shop | null> {
  const uid = await getUserId();
  if (!uid) return null;
  return one<Shop>("select * from shops where user_id = $1", [uid]);
}

/** Dipakai di halaman & server action studio: wajib login. */
export async function requireShop(): Promise<Shop> {
  const shop = await getShop();
  if (!shop) redirect("/masuk");
  return shop;
}
