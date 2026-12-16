/**
 * Logo media sosial & toko online untuk widget Kontak. Logo merek dari paket simple-icons (CC0);
 * yang tidak tersedia di sana (LinkedIn, Tokopedia, Lazada, TikTok Shop) memakai tanda sederhana berwarna merek.
 */
import {
  siWhatsapp,
  siInstagram,
  siTiktok,
  siFacebook,
  siX,
  siYoutube,
  siThreads,
  siPinterest,
  siTelegram,
  siLine,
  siShopee,
  siBukalapak,
  siBlibli,
  siEtsy,
  siLinktree,
  siGmail,
  siGooglemaps,
} from "simple-icons";
import { Globe, Link2 } from "lucide-react";
import type { SocialKey, ContactLink } from "@/lib/blocks";
import { waLink } from "@/lib/format";

type Icon = { path: string; hex: string };
type Platform = {
  label: string;
  icon?: Icon;
  /** tanda sederhana untuk merek yang tidak ada di simple-icons */
  mark?: { text: string; hex: string };
  placeholder: string;
  hint: string;
  url: (v: string) => string;
};

/** Teks platform (label, petunjuk, contoh isian) dalam bahasa Inggris. */
const PLAT_EN: Record<string, string> = {
  "Nomor WhatsApp": "WhatsApp number",
  "Nama akun": "Account name",
  "Nama halaman": "Page name",
  "Nama kanal": "Channel name",
  "Tautan profil": "Profile link",
  "Tautan LINE": "LINE link",
  "Tautan toko": "Shop link",
  "Alamat website": "Website address",
  Tautan: "Link",
  "Alamat email": "Email address",
  "Kota / alamat": "City / address",
  Lokasi: "Location",
  "Tautan lain": "Other link",
  "@namatoko": "@shopname",
  "@namakanal": "@channelname",
  namatoko: "shopname",
  "namatoko atau tautan": "shopname or link",
  "linkedin.com/in/nama": "linkedin.com/in/name",
  "shopee.co.id/namatoko": "shopee.co.id/shopname",
  "tokopedia.com/namatoko": "tokopedia.com/shopname",
  "tautan etalase": "storefront link",
  "www.tokoku.com": "www.myshop.com",
  "linktr.ee/namatoko": "linktr.ee/shopname",
  "halo@tokoku.com": "hello@myshop.com",
  "Semarang atau alamat lengkap": "Semarang or full address",
};
export const pl = (s: string, lang: "id" | "en") => (lang === "en" ? PLAT_EN[s] ?? s : s);

const handle = (v: string) => v.trim().replace(/^@/, "").replace(/\s+/g, "");
const asUrl = (v: string) => (/^https?:\/\//i.test(v.trim()) ? v.trim() : `https://${v.trim().replace(/^\/+/, "")}`);
const viaHandle = (base: string) => (v: string) => (/^https?:\/\//i.test(v.trim()) ? v.trim() : `${base}${handle(v)}`);

export const PLATFORMS: Record<SocialKey, Platform> = {
  whatsapp: { label: "WhatsApp", icon: siWhatsapp, placeholder: "08123456789", hint: "Nomor WhatsApp", url: (v) => waLink(v, "Halo!") },
  instagram: { label: "Instagram", icon: siInstagram, placeholder: "@namatoko", hint: "Nama akun", url: viaHandle("https://instagram.com/") },
  tiktok: { label: "TikTok", icon: siTiktok, placeholder: "@namatoko", hint: "Nama akun", url: viaHandle("https://www.tiktok.com/@") },
  facebook: { label: "Facebook", icon: siFacebook, placeholder: "namatoko atau tautan", hint: "Nama halaman", url: viaHandle("https://facebook.com/") },
  x: { label: "X (Twitter)", icon: siX, placeholder: "@namatoko", hint: "Nama akun", url: viaHandle("https://x.com/") },
  youtube: { label: "YouTube", icon: siYoutube, placeholder: "@namakanal", hint: "Nama kanal", url: viaHandle("https://youtube.com/@") },
  linkedin: { label: "LinkedIn", mark: { text: "in", hex: "0A66C2" }, placeholder: "linkedin.com/in/nama", hint: "Tautan profil", url: asUrl },
  threads: { label: "Threads", icon: siThreads, placeholder: "@namatoko", hint: "Nama akun", url: viaHandle("https://www.threads.net/@") },
  pinterest: { label: "Pinterest", icon: siPinterest, placeholder: "namatoko", hint: "Nama akun", url: viaHandle("https://pinterest.com/") },
  telegram: { label: "Telegram", icon: siTelegram, placeholder: "@namatoko", hint: "Nama akun", url: viaHandle("https://t.me/") },
  line: { label: "LINE", icon: siLine, placeholder: "line.me/ti/p/…", hint: "Tautan LINE", url: asUrl },
  shopee: { label: "Shopee", icon: siShopee, placeholder: "shopee.co.id/namatoko", hint: "Tautan toko", url: asUrl },
  tokopedia: { label: "Tokopedia", mark: { text: "T", hex: "03AC0E" }, placeholder: "tokopedia.com/namatoko", hint: "Tautan toko", url: asUrl },
  lazada: { label: "Lazada", mark: { text: "L", hex: "0F146D" }, placeholder: "lazada.co.id/shop/…", hint: "Tautan toko", url: asUrl },
  bukalapak: { label: "Bukalapak", icon: siBukalapak, placeholder: "bukalapak.com/u/…", hint: "Tautan toko", url: asUrl },
  blibli: { label: "Blibli", icon: siBlibli, placeholder: "blibli.com/merchant/…", hint: "Tautan toko", url: asUrl },
  tiktokshop: { label: "TikTok Shop", icon: siTiktok, placeholder: "tautan etalase", hint: "Tautan toko", url: asUrl },
  etsy: { label: "Etsy", icon: siEtsy, placeholder: "etsy.com/shop/…", hint: "Tautan toko", url: asUrl },
  website: { label: "Website", placeholder: "www.tokoku.com", hint: "Alamat website", url: asUrl },
  linktree: { label: "Linktree", icon: siLinktree, placeholder: "linktr.ee/namatoko", hint: "Tautan", url: asUrl },
  email: { label: "Email", icon: siGmail, placeholder: "halo@tokoku.com", hint: "Alamat email", url: (v) => `mailto:${v.trim()}` },
  lokasi: { label: "Lokasi", icon: siGooglemaps, placeholder: "Semarang atau alamat lengkap", hint: "Kota / alamat", url: (v) => (/^https?:\/\//i.test(v) ? v : `https://www.google.com/maps/search/${encodeURIComponent(v.trim())}`) },
  lainnya: { label: "Tautan lain", placeholder: "https://…", hint: "Tautan", url: asUrl },
};

/** Teks yang tampil di kartu kontak. */
export function linkText(l: ContactLink) {
  if (l.l) return l.l;
  const p = PLATFORMS[l.k];
  if (["instagram", "tiktok", "x", "threads", "telegram"].includes(l.k) && !/^https?:/i.test(l.v)) return `@${handle(l.v)}`;
  if (l.k === "whatsapp" || l.k === "lokasi" || l.k === "email") return l.v;
  // tampilkan alamat singkat (tanpa https://www.), misal shopee.co.id/looma
  const short = l.v.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/+$/, "");
  if (!short) return p.label;
  if (!short.includes(".") && !short.includes("/")) return `@${handle(short)}`;
  return short.length > 34 ? short.slice(0, 33) + "…" : short;
}

export function SocialLogo({ k, size = 22, mono }: { k: SocialKey; size?: number; mono?: string }) {
  const p = PLATFORMS[k];
  if (p.icon)
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={p.label} fill={mono ?? `#${p.icon.hex}`} className="shrink-0">
        <path d={p.icon.path} />
      </svg>
    );
  if (p.mark)
    return (
      <span
        role="img"
        aria-label={p.label}
        className="grid shrink-0 place-items-center font-bold text-white"
        style={{ width: size, height: size, borderRadius: size * 0.22, background: mono ?? `#${p.mark.hex}`, fontSize: size * 0.55, lineHeight: 1, fontFamily: "system-ui, sans-serif" }}
      >
        {p.mark.text}
      </span>
    );
  const I = k === "website" ? Globe : Link2;
  return <I size={size} className="shrink-0" style={{ color: mono ?? "var(--s-accent, #5B4BB5)" }} aria-label={p.label} />;
}

/** Tautan kontak bawaan dari Pengaturan toko (dipakai sebelum pemilik mengubah daftarnya). */
export function linksFromShop(shop: { whatsapp: string; instagram: string; city: string }): ContactLink[] {
  const out: ContactLink[] = [];
  if (shop.whatsapp) out.push({ id: "wa", k: "whatsapp", v: shop.whatsapp });
  if (shop.instagram) out.push({ id: "ig", k: "instagram", v: shop.instagram });
  if (shop.city) out.push({ id: "kota", k: "lokasi", v: shop.city });
  return out;
}
