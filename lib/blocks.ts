/** Blok-blok Website Toko. Disimpan sebagai array JSON di kolom shops.site. */

import type { Lang } from "./i18n";
import { DEFAULTS_EN, NAV_EN } from "./blocks-en";

export type BlockType =
  | "navbar"
  | "hero"
  | "announce"
  | "about"
  | "text"
  | "features"
  | "stats"
  | "catalog"
  | "gallery"
  | "process"
  | "testimonials"
  | "cta"
  | "order"
  | "contact"
  | "faq";

export type Block = { id: string; type: BlockType; props: Record<string, string> };

/** kind "json": daftar (tautan kontak, kartu katalog, menu navbar) disimpan sebagai teks JSON, diedit dengan editor khusus. */
export type FieldDef = { key: string; label: string; kind: "text" | "textarea" | "select" | "json" | "link" | "picks"; hint?: string; options?: { value: string; label: string }[] };

/* ---------- Daftar di dalam blok ---------- */
export const SOCIAL_KEYS = [
  "whatsapp", "instagram", "tiktok", "facebook", "x", "youtube", "linkedin", "threads", "pinterest", "telegram", "line",
  "shopee", "tokopedia", "lazada", "bukalapak", "blibli", "tiktokshop", "etsy", "website", "linktree", "email", "lokasi", "lainnya",
] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];
export type ContactLink = { id: string; k: SocialKey; v: string; l?: string; u?: string };
export type Review = { id: string; q: string; n: string };
export type FaqItem = { id: string; q: string; a: string };
export const MAX_LINKS = 5;
export const MAX_REVIEWS = 7;
export const MAX_FAQ = 20;
export type CatalogCard = { id: string; n: string; p: number; d: string; img?: string; pid?: string; cat?: string };
/** target: "produk" (halaman semua produk), "p:<idHalaman>", "b:<idBlok>" (bagian di halaman mana pun), "wa", atau alamat https://… */
export type NavItem = { id: string; l: string; t: string };

const rid = () => Math.random().toString(36).slice(2, 10);
export const newId = rid;

/** Nilai jsonb yang (di data lama) tersimpan sebagai teks JSON: buka sampai jadi objek/array. */
export function unwrapJson(v: unknown): unknown {
  let x = v;
  for (let i = 0; i < 3 && typeof x === "string"; i++) {
    try {
      x = JSON.parse(x);
    } catch {
      return x;
    }
  }
  return x;
}

export function readJson<T>(raw: string | undefined): T[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}
const cut = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
const okId = (v: unknown) => (typeof v === "string" && /^[a-z0-9-]{1,40}$/i.test(v) ? v : rid());

function cleanJson(type: BlockType, key: string, raw: unknown): string {
  const arr = readJson<Record<string, unknown>>(typeof raw === "string" ? raw : "");
  if (type === "contact" && key === "links") {
    const out: ContactLink[] = arr
      .filter((x) => SOCIAL_KEYS.includes(x.k as SocialKey))
      .slice(0, MAX_LINKS)
      .map((x) => {
        const u = cut(x.u, 300).trim();
        return { id: okId(x.id), k: x.k as SocialKey, v: cut(x.v, 200).trim(), ...(x.l ? { l: cut(x.l, 60) } : {}), ...(/^(https?:\/\/|mailto:|tel:)[^\s]+$/i.test(u) ? { u } : {}) };
      });
    return out.length ? JSON.stringify(out) : "";
  }
  if (type === "testimonials" && key === "items") {
    const out: Review[] = arr.slice(0, MAX_REVIEWS).map((x) => ({ id: okId(x.id), q: cut(x.q, 400), n: cut(x.n, 60) }));
    return JSON.stringify(out);
  }
  if (type === "faq" && key === "items") {
    const out: FaqItem[] = arr.slice(0, MAX_FAQ).map((x) => ({ id: okId(x.id), q: cut(x.q, 160), a: cut(x.a, 600) }));
    return JSON.stringify(out);
  }
  if (type === "catalog" && key === "items") {
    const out: CatalogCard[] = arr.slice(0, 60).map((x) => ({
      id: okId(x.id),
      n: cut(x.n, 80),
      p: Math.max(0, Math.min(1_000_000_000, Math.round(Number(x.p) || 0))),
      d: cut(x.d, 300),
      ...(typeof x.img === "string" && /^[a-z0-9-]{4,60}$/i.test(x.img) ? { img: x.img } : {}),
      ...(typeof x.pid === "string" && /^[a-z0-9-]{4,60}$/i.test(x.pid) ? { pid: x.pid } : {}),
      ...(x.cat ? { cat: cut(x.cat, 30) } : {}),
    }));
    return out.length ? JSON.stringify(out) : "";
  }
  if (type === "navbar" && key === "items") {
    const out: NavItem[] = arr
      .slice(0, 8)
      .map((x) => ({ id: okId(x.id), l: cut(x.l, 30), t: cut(x.t, 300) }))
      .filter((x) => okLink(x.t) !== null);
    return JSON.stringify(out);
  }
  return "";
}

export type BlockGroup = "Pembuka" | "Cerita" | "Jualan" | "Info";

/** Tujuan tombol: "wa", "produk" (halaman semua produk), "b:<idBlok>", nama bagian lama ("katalog", "pesan", "kontak"), atau https://… */
export function okLink(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (/^(wa|produk|katalog|pesan|kontak|tentang|galeri|proses|ulasan|tanya)$/.test(t)) return t;
  if (/^[bp]:[a-z0-9]{4,16}$/i.test(t)) return t;
  if (/^https?:\/\/[^\s]{1,300}$/i.test(t)) return t;
  return null;
}

export const BLOCK_DEFS: Record<
  BlockType,
  { label: string; desc: string; group: BlockGroup; fields: FieldDef[]; defaults: Record<string, string> }
> = {
  navbar: {
    label: "Menu Atas",
    desc: "Nama toko dan menu navigasi di bagian paling atas",
    group: "Pembuka",
    fields: [
      { key: "brand", label: "Nama di menu", kind: "text", hint: "Kosongkan untuk memakai nama toko." },
      { key: "items", label: "Isi menu", kind: "json" },
      { key: "chat", label: "Tulisan tombol chat", kind: "text", hint: "Kosongkan untuk menyembunyikan tombol WhatsApp." },
    ],
    defaults: { brand: "", items: "", chat: "Chat" },
  },
  hero: {
    label: "Sampul",
    desc: "Judul besar dan ajakan di bagian paling atas",
    group: "Pembuka",
    fields: [
      { key: "eyebrow", label: "Teks kecil di atas judul", kind: "text" },
      { key: "title", label: "Judul utama", kind: "textarea" },
      { key: "subtitle", label: "Kalimat pendukung", kind: "textarea" },
      { key: "cta", label: "Tulisan tombol", kind: "text" },
      { key: "target", label: "Tombol menuju", kind: "link" },
      { key: "cta2", label: "Tulisan tombol kedua", kind: "text", hint: "Kosongkan kalau cukup satu tombol." },
      { key: "target2", label: "Tombol kedua menuju", kind: "link" },
      {
        key: "media",
        label: "Gambar di samping",
        kind: "select",
        options: [
          { value: "produk", label: "Pakai foto produk toko" },
          { value: "none", label: "Tanpa gambar" },
        ],
      },
      { key: "pick", label: "Produk yang ditampilkan", kind: "picks", hint: "Pilih sampai 4. Kosongkan untuk memakai produk terbaru (yang punya foto didahulukan)." },
    ],
    defaults: {
      target: "katalog",
      cta2: "",
      target2: "wa",
      media: "produk",
      pick: "",
      eyebrow: "Buatan tangan, dibuat satu per satu",
      title: "Hangatnya dibuat pelan-pelan, untuk kamu.",
      subtitle: "Karya handmade yang dibuat dengan sabar dari rumah kami, untuk dipakai dan disayang lama.",
      cta: "Lihat karya",
    },
  },
  about: {
    label: "Tentang Kami",
    desc: "Cerita singkat di balik toko",
    group: "Cerita",
    fields: [
      { key: "label", label: "Label kecil", kind: "text" },
      { key: "title", label: "Judul", kind: "text" },
      { key: "body", label: "Cerita", kind: "textarea" },
      { key: "since", label: "Berkarya sejak", kind: "text", hint: "Contoh: 2019" },
      { key: "sinceLabel", label: "Teks di bawah tahun", kind: "text" },
    ],
    defaults: {
      label: "Tentang kami",
      sinceLabel: "mulai berkarya",
      title: "Dari hobi jadi karya",
      body: "Semuanya dimulai dari hobi di sela waktu luang. Sekarang setiap karya kami buat dengan tangan, memakai bahan pilihan, dan dicek satu per satu sebelum sampai ke tanganmu.",
      since: "2020",
    },
  },
  catalog: {
    label: "Katalog",
    desc: "Kartu produk dengan foto. Beranda menampilkan 6, sisanya di halaman Produk",
    group: "Jualan",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "subtitle", label: "Keterangan", kind: "text" },
      {
        key: "mode",
        label: "Isi kartu",
        kind: "select",
        options: [
          { value: "auto", label: "Otomatis dari menu Produk" },
          { value: "manual", label: "Atur sendiri" },
        ],
      },
      { key: "items", label: "Kartu produk", kind: "json" },
    ],
    defaults: { title: "Karya pilihan", subtitle: "Bisa dipesan dengan warna dan ukuran sesuai keinginan.", mode: "auto", items: "" },
  },
  process: {
    label: "Proses Pembuatan",
    desc: "Langkah-langkah membuat karya",
    group: "Cerita",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "s1", label: "Langkah 1", kind: "text" },
      { key: "s2", label: "Langkah 2", kind: "text" },
      { key: "s3", label: "Langkah 3", kind: "text" },
      { key: "s4", label: "Langkah 4", kind: "text" },
    ],
    defaults: {
      title: "Bagaimana karya kami dibuat",
      s1: "Ngobrol dulu soal warna, ukuran, dan kebutuhanmu",
      s2: "Pilih bahan yang bagus dan awet",
      s3: "Dibuat dengan tangan, satu per satu",
      s4: "Dicek, dikemas rapi, lalu dikirim",
    },
  },
  testimonials: {
    label: "Kata Pembeli",
    desc: "Ulasan dari pembeli",
    group: "Jualan",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "items", label: "Ulasan", kind: "json" },
    ],
    defaults: {
      title: "Kata mereka",
      items: JSON.stringify([
        { id: "rv1", q: "Bonekanya lembut dan rapi banget, anakku langsung bawa tidur tiap malam.", n: "Dewi, Semarang" },
        { id: "rv2", q: "Pesan custom warna seragam kantor, hasilnya persis seperti yang diminta.", n: "Arif, Solo" },
        { id: "rv3", q: "Dikemas cantik, langsung siap jadi kado. Penjualnya juga ramah.", n: "Nadia, Jakarta" },
      ]),
    },
  },
  order: {
    label: "Formulir Pesan",
    desc: "Pembeli kirim permintaan, masuk ke Papan Pesanan",
    group: "Jualan",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "subtitle", label: "Keterangan", kind: "textarea" },
    ],
    defaults: {
      title: "Mau pesan atau custom?",
      subtitle: "Ceritakan yang kamu inginkan. Kami balas lewat WhatsApp untuk membahas harga dan waktu pengerjaan.",
    },
  },
  contact: {
    label: "Kontak",
    desc: "WhatsApp, media sosial, toko online, dan lokasi",
    group: "Info",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "note", label: "Catatan", kind: "textarea" },
      { key: "links", label: "Tautan kontak", kind: "json" },
    ],
    defaults: { title: "Mampir & ngobrol", note: "Balasan paling cepat lewat WhatsApp, setiap hari pukul 08.00–20.00.", links: "" },
  },
  faq: {
    label: "Tanya Jawab",
    desc: "Pertanyaan yang sering muncul",
    group: "Info",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "items", label: "Pertanyaan & jawaban", kind: "json" },
    ],
    defaults: {
      title: "Sering ditanyakan",
      items: JSON.stringify([
        { id: "fq1", q: "Berapa lama pengerjaannya?", a: "Tergantung ukuran. Karya kecil sekitar 3–5 hari kerja, yang besar sekitar 1–2 minggu." },
        { id: "fq2", q: "Bisa pilih warna sendiri?", a: "Bisa. Kirim contoh warna, kami carikan bahan yang paling mendekati." },
        { id: "fq3", q: "Bagaimana cara merawatnya?", a: "Simpan di tempat kering dan teduh. Cara merawat khusus kami sertakan di setiap paket." },
      ]),
    },
  },
  announce: {
    label: "Pengumuman",
    desc: "Pita kecil untuk info promo atau libur",
    group: "Pembuka",
    fields: [
      { key: "text", label: "Isi pengumuman", kind: "text" },
      { key: "button", label: "Tulisan tautan", kind: "text", hint: "Kosongkan kalau tidak perlu tautan" },
      { key: "target", label: "Tautan menuju", kind: "link" },
    ],
    defaults: { text: "Pre-order kado akhir tahun dibuka sampai 20 Desember!", button: "Pesan sekarang", target: "pesan" },
  },
  text: {
    label: "Teks Bebas",
    desc: "Judul dan paragraf untuk info apa saja",
    group: "Cerita",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "body", label: "Isi", kind: "textarea" },
    ],
    defaults: {
      title: "Kenapa buatan tangan?",
      body: "Setiap detail dibuat dengan tangan, jadi tidak ada dua karya yang benar-benar sama. Itu yang membuatnya istimewa untuk dijadikan kado.",
    },
  },
  features: {
    label: "Keunggulan",
    desc: "Tiga alasan pembeli memilih tokomu",
    group: "Cerita",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "t1", label: "Keunggulan 1", kind: "text" },
      { key: "d1", label: "Penjelasan 1", kind: "textarea" },
      { key: "t2", label: "Keunggulan 2", kind: "text" },
      { key: "d2", label: "Penjelasan 2", kind: "textarea" },
      { key: "t3", label: "Keunggulan 3", kind: "text" },
      { key: "d3", label: "Penjelasan 3", kind: "textarea" },
    ],
    defaults: {
      title: "Yang kamu dapat",
      t1: "Bisa custom",
      d1: "Pilih warna, ukuran, sampai inisial nama.",
      t2: "Bahan pilihan",
      d2: "Memakai bahan yang aman, nyaman, dan awet.",
      t3: "Dikemas rapi",
      d3: "Siap jadi kado, lengkap dengan kartu ucapan.",
    },
  },
  stats: {
    label: "Angka Toko",
    desc: "Tiga angka yang membanggakan",
    group: "Cerita",
    fields: [
      { key: "n1", label: "Angka 1", kind: "text" },
      { key: "l1", label: "Keterangan 1", kind: "text" },
      { key: "n2", label: "Angka 2", kind: "text" },
      { key: "l2", label: "Keterangan 2", kind: "text" },
      { key: "n3", label: "Angka 3", kind: "text" },
      { key: "l3", label: "Keterangan 3", kind: "text" },
    ],
    defaults: { n1: "500+", l1: "karya sudah terkirim", n2: "4,9", l2: "rata-rata ulasan", n3: "12", l3: "kota pembeli" },
  },
  gallery: {
    label: "Galeri Foto",
    desc: "Foto produk disusun seperti majalah",
    group: "Jualan",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "subtitle", label: "Keterangan", kind: "text" },
    ],
    defaults: { title: "Galeri karya", subtitle: "Sebagian karya yang pernah kami buat." },
  },
  cta: {
    label: "Ajakan",
    desc: "Kotak mencolok dengan satu tombol",
    group: "Jualan",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "subtitle", label: "Kalimat pendukung", kind: "textarea" },
      { key: "button", label: "Tulisan tombol", kind: "text" },
      { key: "target", label: "Tombol menuju", kind: "link" },
    ],
    defaults: {
      title: "Punya ide hadiah sendiri?",
      subtitle: "Ceritakan saja, kami bantu wujudkan jadi karya.",
      button: "Chat sekarang",
      target: "wa",
    },
  },
};

/** Widget yang bisa ditambahkan (Menu Atas selalu ada satu, tidak bisa ditambah lagi). */
export const BLOCK_ORDER: BlockType[] = ["hero", "announce", "about", "text", "features", "stats", "process", "catalog", "gallery", "testimonials", "cta", "order", "faq", "contact"];
export const BLOCK_GROUPS: BlockGroup[] = ["Pembuka", "Cerita", "Jualan", "Info"];

export function makeBlock(type: BlockType, props?: Record<string, string>, lang: Lang = "id"): Block {
  const base = lang === "en" ? { ...BLOCK_DEFS[type].defaults, ...(DEFAULTS_EN[type] ?? {}) } : BLOCK_DEFS[type].defaults;
  return { id: Math.random().toString(36).slice(2, 10), type, props: { ...base, ...(props ?? {}) } };
}

/** Menu bawaan: bagian-bagian penting di beranda + halaman Produk. */
const NAV_DEFAULT: Partial<Record<BlockType, string>> = { about: "Tentang", catalog: "Katalog", order: "Pesan", contact: "Kontak" };
export function defaultNav(blocks: Block[], lang: Lang = "id"): string {
  const items: NavItem[] = [];
  const tr = (x: string) => (lang === "en" ? NAV_EN[x] ?? x : x);
  for (const b of blocks) {
    const l0 = NAV_DEFAULT[b.type];
    const l = l0 && tr(l0);
    if (l && !items.some((x) => x.l === l)) items.push({ id: rid(), l, t: `b:${b.id}` });
  }
  if (blocks.some((b) => b.type === "catalog")) items.splice(Math.min(2, items.length), 0, { id: rid(), l: tr("Produk"), t: "produk" });
  return JSON.stringify(items);
}

export function defaultSite(lang: Lang = "id"): Block[] {
  const body = (["hero", "about", "catalog", "process", "order", "contact"] as BlockType[]).map((t) => makeBlock(t, undefined, lang));
  return [makeBlock("navbar", { items: defaultNav(body, lang) }, lang), ...body];
}

/** Validasi ketat: hanya tipe & field yang dikenal, teks dipotong, tidak ada HTML. */
export function sanitizeSite(input: unknown, seen: Set<string> = new Set()): Block[] {
  if (!Array.isArray(input)) return defaultSite();
  const out: Block[] = [];
  for (const raw of input.slice(0, 30)) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as { id?: unknown; type?: unknown; props?: unknown };
    if (typeof r.type !== "string" || !(r.type in BLOCK_DEFS)) continue;
    const type = r.type as BlockType;
    const def = BLOCK_DEFS[type];
    const props: Record<string, string> = {};
    const src = (r.props && typeof r.props === "object" ? r.props : {}) as Record<string, unknown>;
    for (const f of def.fields) {
      const v = src[f.key];
      if (f.kind === "json") {
        props[f.key] = v === undefined ? def.defaults[f.key] ?? "" : cleanJson(type, f.key, v);
        continue;
      }
      if (f.kind === "picks") {
        props[f.key] = typeof v === "string" ? v.split(",").map((x) => x.trim()).filter((x) => /^[a-z0-9-]{4,60}$/i.test(x)).slice(0, 4).join(",") : "";
        continue;
      }
      if (f.kind === "link") {
        props[f.key] = okLink(v) ?? def.defaults[f.key] ?? "wa";
        continue;
      }
      if (f.kind === "select") {
        props[f.key] = typeof v === "string" && f.options?.some((o) => o.value === v) ? v : def.defaults[f.key] ?? f.options?.[0]?.value ?? "";
        continue;
      }
      props[f.key] = typeof v === "string" ? v.slice(0, f.kind === "textarea" ? 600 : 140) : def.defaults[f.key] ?? "";
    }
    // data lama: ulasan & tanya jawab dulu berupa field bernomor
    if ((type === "testimonials" || type === "faq") && src.items === undefined && (src.q1 !== undefined || src.q2 !== undefined)) {
      const list: Record<string, string>[] = [];
      for (let k = 1; k <= 3; k++) {
        const q = src[`q${k}`];
        if (typeof q === "string" && q.trim()) list.push(type === "faq" ? { id: rid(), q, a: String(src[`a${k}`] ?? "") } : { id: rid(), q, n: String(src[`n${k}`] ?? "") });
      }
      props.items = cleanJson(type, "items", JSON.stringify(list));
    }
    // data lama: katalog yang sudah punya kartu sendiri berarti "Atur sendiri"
    if (type === "catalog" && src.mode === undefined && props.items) props.mode = "manual";
    let id = typeof r.id === "string" && /^[a-z0-9]{4,16}$/i.test(r.id) ? r.id : rid();
    while (seen.has(id)) id = rid();
    seen.add(id);
    out.push({ id, type, props });
  }
  // tepat satu Menu Atas, selalu paling atas
  const navs = out.filter((b) => b.type === "navbar");
  const body = out.filter((b) => b.type !== "navbar");
  const nav = navs[0] ?? makeBlock("navbar", { items: "" });
  if (!navs.length || nav.props.items === "") nav.props.items = defaultNav(body);
  return [nav, ...body];
}

/* ---------- Banyak halaman ---------- */
export type SitePage = { id: string; name: string; path: string; desc: string; blocks: Block[] };
export type SiteDoc = { nav: Block; pages: SitePage[] };
export const MAX_PAGES = 12;
/** Alamat yang dipakai sistem (halaman Semua produk). */
export const RESERVED_PATHS = new Set(["produk", "api", "s"]);
export const toPath = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

export function newPage(name: string, path: string, desc: string, lang: Lang = "id"): SitePage {
  return { id: rid(), name, path, desc, blocks: [makeBlock("text", { title: name, body: desc || (lang === "en" ? "Write this page's content here." : "Tulis isi halaman ini di sini.") }, lang)] };
}

/** Baca isi website: format lama (daftar widget) atau format halaman. Selalu ada beranda (alamat kosong) di urutan pertama. */
export function sanitizeDoc(raw: unknown): SiteDoc {
  const input = unwrapJson(raw);
  const seen = new Set<string>();
  let navRaw: unknown = null;
  let pagesRaw: unknown[] = [];
  if (Array.isArray(input)) {
    navRaw = input.find((b) => b && typeof b === "object" && (b as Block).type === "navbar") ?? null;
    pagesRaw = [{ id: "home", name: "Beranda", path: "", desc: "", blocks: input.filter((b) => !(b && typeof b === "object" && (b as Block).type === "navbar")) }];
  } else if (input && typeof input === "object") {
    const o = input as { nav?: unknown; pages?: unknown };
    navRaw = o.nav ?? null;
    pagesRaw = Array.isArray(o.pages) ? o.pages : [];
  } else {
    const d = defaultSite();
    navRaw = d[0];
    pagesRaw = [{ id: "home", name: "Beranda", path: "", desc: "", blocks: d.slice(1) }];
  }
  const pages: SitePage[] = [];
  const paths = new Set<string>();
  for (const raw of pagesRaw.slice(0, MAX_PAGES)) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const home = !pages.length;
    let path = home ? "" : toPath(typeof r.path === "string" ? r.path : "");
    if (!home && (!path || RESERVED_PATHS.has(path) || paths.has(path))) path = `${path || "halaman"}-${pages.length + 1}`;
    paths.add(path);
    const blocks = sanitizeSite(Array.isArray(r.blocks) ? r.blocks : [], seen).filter((b) => b.type !== "navbar");
    let id = typeof r.id === "string" && /^[a-z0-9]{4,16}$/i.test(r.id) ? r.id : rid();
    if (pages.some((p) => p.id === id)) id = rid();
    pages.push({ id, name: cut(r.name, 40).trim() || (home ? "Beranda" : "Halaman"), path, desc: cut(r.desc, 200), blocks });
  }
  if (!pages.length) pages.push({ id: "home", name: "Beranda", path: "", desc: "", blocks: defaultSite().slice(1) });
  const nav = sanitizeSite(navRaw ? [navRaw] : [], seen)[0];
  // buang menu yang tujuannya sudah dihapus
  const blockIds = new Set(pages.flatMap((p) => p.blocks.map((b) => b.id)));
  const pageIds = new Set(pages.map((p) => p.id));
  const items = readJson<NavItem>(nav.props.items).filter((x) => (x.t.startsWith("b:") ? blockIds.has(x.t.slice(2)) : x.t.startsWith("p:") ? pageIds.has(x.t.slice(2)) : true));
  nav.props.items = navRaw && (navRaw as Block).props?.items !== "" ? JSON.stringify(items) : defaultNav(pages[0].blocks);
  return { nav, pages };
}

/** Peta untuk tautan: halaman tiap widget & widget pertama tiap jenis. */
export type SiteMap = { pages: { id: string; name: string; path: string }[]; blockPage: Record<string, string>; firstOfType: Partial<Record<BlockType, string>> };
export function siteMap(doc: SiteDoc): SiteMap {
  const blockPage: Record<string, string> = {};
  const firstOfType: Partial<Record<BlockType, string>> = {};
  for (const p of doc.pages)
    for (const b of p.blocks) {
      blockPage[b.id] = p.path;
      if (!firstOfType[b.type]) firstOfType[b.type] = b.id;
    }
  return { pages: doc.pages.map(({ id, name, path }) => ({ id, name, path })), blockPage, firstOfType };
}

export type ThemeId = "hangat" | "laut" | "ceria" | "galeri";

export const THEMES: Record<
  ThemeId,
  { name: string; desc: string; vars: Record<string, string>; swatch: string[] }
> = {
  hangat: {
    name: "Hangat",
    desc: "Krem lembut, terakota, huruf berkait yang ramah",
    swatch: ["#F6EFE4", "#B5502F", "#2B2420"],
    vars: {
      "--s-bg": "#F6EFE4",
      "--s-surface": "#FFFBF5",
      "--s-ink": "#2B2420",
      "--s-muted": "#6B5D52",
      "--s-accent": "#B5502F",
      "--s-accent-ink": "#FFFFFF",
      "--s-soft": "#EEDCCB",
      "--s-line": "#E3D3C1",
      "--s-display": "'Fraunces Variable', Georgia, serif",
      "--s-body": "'Figtree Variable', system-ui, sans-serif",
      "--s-radius": "20px",
      "--s-display-weight": "560",
    },
  },
  laut: {
    name: "Laut Teduh",
    desc: "Biru dalam dan buih laut, tenang dan elegan",
    swatch: ["#0F2430", "#7FD1C2", "#EAF4F1"],
    vars: {
      "--s-bg": "#0F2430",
      "--s-surface": "#163343",
      "--s-ink": "#EAF4F1",
      "--s-muted": "#A9C2C4",
      "--s-accent": "#7FD1C2",
      "--s-accent-ink": "#0F2430",
      "--s-soft": "#1D4152",
      "--s-line": "#29505F",
      "--s-display": "'Instrument Serif', Georgia, serif",
      "--s-body": "'Figtree Variable', system-ui, sans-serif",
      "--s-radius": "14px",
      "--s-display-weight": "400",
    },
  },
  ceria: {
    name: "Pastel Ceria",
    desc: "Merah muda dan mint, bulat dan riang",
    swatch: ["#FFF3F1", "#E2557A", "#2F6E62"],
    vars: {
      "--s-bg": "#FFF3F1",
      "--s-surface": "#FFFFFF",
      "--s-ink": "#2A1E24",
      "--s-muted": "#6E5A62",
      "--s-accent": "#D2456C",
      "--s-accent-ink": "#FFFFFF",
      "--s-soft": "#D9F0E8",
      "--s-line": "#F2D6DB",
      "--s-display": "'Bricolage Grotesque Variable', system-ui, sans-serif",
      "--s-body": "'Figtree Variable', system-ui, sans-serif",
      "--s-radius": "28px",
      "--s-display-weight": "700",
    },
  },
  galeri: {
    name: "Galeri Monokrom",
    desc: "Hitam-putih, lega, seperti katalog pameran",
    swatch: ["#FAFAF7", "#111111", "#C9C4B8"],
    vars: {
      "--s-bg": "#FAFAF7",
      "--s-surface": "#FFFFFF",
      "--s-ink": "#111111",
      "--s-muted": "#5C5C58",
      "--s-accent": "#111111",
      "--s-accent-ink": "#FAFAF7",
      "--s-soft": "#EDEBE5",
      "--s-line": "#DEDBD2",
      "--s-display": "'Instrument Serif', Georgia, serif",
      "--s-body": "'Figtree Variable', system-ui, sans-serif",
      "--s-radius": "2px",
      "--s-display-weight": "400",
    },
  },
};

export const themeOf = (id: string) => THEMES[(id in THEMES ? id : "hangat") as ThemeId];
