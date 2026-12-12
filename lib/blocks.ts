/** Blok-blok Website Toko. Disimpan sebagai array JSON di kolom shops.site. */

export type BlockType = "hero" | "about" | "catalog" | "process" | "testimonials" | "order" | "contact" | "faq";

export type Block = { id: string; type: BlockType; props: Record<string, string> };

export type FieldDef = { key: string; label: string; kind: "text" | "textarea"; hint?: string };

export const BLOCK_DEFS: Record<
  BlockType,
  { label: string; desc: string; fields: FieldDef[]; defaults: Record<string, string> }
> = {
  hero: {
    label: "Sampul",
    desc: "Judul besar dan ajakan di bagian paling atas",
    fields: [
      { key: "eyebrow", label: "Teks kecil di atas judul", kind: "text" },
      { key: "title", label: "Judul utama", kind: "textarea" },
      { key: "subtitle", label: "Kalimat pendukung", kind: "textarea" },
      { key: "cta", label: "Tulisan tombol", kind: "text" },
    ],
    defaults: {
      eyebrow: "Rajutan tangan, dibuat satu per satu",
      title: "Hangatnya dibuat pelan-pelan, untuk kamu.",
      subtitle: "Boneka, tas, dan aksesori crochet yang dirajut dengan sabar dari rumah kami.",
      cta: "Lihat karya",
    },
  },
  about: {
    label: "Tentang Kami",
    desc: "Cerita singkat di balik toko",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "body", label: "Cerita", kind: "textarea" },
      { key: "since", label: "Merajut sejak", kind: "text", hint: "Contoh: 2019" },
    ],
    defaults: {
      title: "Dari satu gulung benang",
      body: "Semuanya dimulai dari hobi di sela waktu luang. Sekarang setiap karya kami rajut dengan tangan, memakai benang pilihan, dan dicek satu per satu sebelum sampai ke tanganmu.",
      since: "2020",
    },
  },
  catalog: {
    label: "Katalog",
    desc: "Produk diambil otomatis dari menu Produk",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "subtitle", label: "Keterangan", kind: "text" },
    ],
    defaults: { title: "Karya pilihan", subtitle: "Bisa dipesan dengan warna dan ukuran sesuai keinginan." },
  },
  process: {
    label: "Proses Pembuatan",
    desc: "Langkah-langkah membuat karya",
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
      s2: "Pilih benang yang lembut dan awet",
      s3: "Dirajut tangan, tusuk demi tusuk",
      s4: "Dicek, dikemas rapi, lalu dikirim",
    },
  },
  testimonials: {
    label: "Kata Pembeli",
    desc: "Ulasan dari pembeli",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "q1", label: "Ulasan 1", kind: "textarea" },
      { key: "n1", label: "Nama 1", kind: "text" },
      { key: "q2", label: "Ulasan 2", kind: "textarea" },
      { key: "n2", label: "Nama 2", kind: "text" },
    ],
    defaults: {
      title: "Kata mereka",
      q1: "Bonekanya lembut dan rapi banget, anakku langsung bawa tidur tiap malam.",
      n1: "Dewi, Semarang",
      q2: "Pesan custom warna seragam kantor, hasilnya persis seperti yang diminta.",
      n2: "Arif, Solo",
    },
  },
  order: {
    label: "Formulir Pesan",
    desc: "Pembeli kirim permintaan, masuk ke Papan Pesanan",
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
    desc: "WhatsApp, Instagram, dan kota",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "note", label: "Catatan", kind: "textarea" },
    ],
    defaults: { title: "Mampir & ngobrol", note: "Balasan paling cepat lewat WhatsApp, setiap hari pukul 08.00–20.00." },
  },
  faq: {
    label: "Tanya Jawab",
    desc: "Pertanyaan yang sering muncul",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "q1", label: "Pertanyaan 1", kind: "text" },
      { key: "a1", label: "Jawaban 1", kind: "textarea" },
      { key: "q2", label: "Pertanyaan 2", kind: "text" },
      { key: "a2", label: "Jawaban 2", kind: "textarea" },
      { key: "q3", label: "Pertanyaan 3", kind: "text" },
      { key: "a3", label: "Jawaban 3", kind: "textarea" },
    ],
    defaults: {
      title: "Sering ditanyakan",
      q1: "Berapa lama pengerjaannya?",
      a1: "Tergantung ukuran. Boneka kecil sekitar 3–5 hari kerja, tas sekitar 1–2 minggu.",
      q2: "Bisa pilih warna sendiri?",
      a2: "Bisa. Kirim contoh warna, kami carikan benang yang paling mendekati.",
      q3: "Bagaimana cara merawatnya?",
      a3: "Cuci tangan dengan air dingin, jangan diperas keras, lalu keringkan di tempat teduh.",
    },
  },
};

export const BLOCK_ORDER: BlockType[] = ["hero", "about", "catalog", "process", "testimonials", "faq", "order", "contact"];

export function makeBlock(type: BlockType, props?: Record<string, string>): Block {
  return { id: Math.random().toString(36).slice(2, 10), type, props: { ...BLOCK_DEFS[type].defaults, ...(props ?? {}) } };
}

export function defaultSite(): Block[] {
  return (["hero", "about", "catalog", "process", "order", "contact"] as BlockType[]).map((t) => makeBlock(t));
}

/** Validasi ketat: hanya tipe & field yang dikenal, teks dipotong, tidak ada HTML. */
export function sanitizeSite(input: unknown): Block[] {
  if (!Array.isArray(input)) return defaultSite();
  const out: Block[] = [];
  for (const raw of input.slice(0, 24)) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as { id?: unknown; type?: unknown; props?: unknown };
    if (typeof r.type !== "string" || !(r.type in BLOCK_DEFS)) continue;
    const type = r.type as BlockType;
    const def = BLOCK_DEFS[type];
    const props: Record<string, string> = {};
    const src = (r.props && typeof r.props === "object" ? r.props : {}) as Record<string, unknown>;
    for (const f of def.fields) {
      const v = src[f.key];
      props[f.key] = typeof v === "string" ? v.slice(0, f.kind === "textarea" ? 600 : 140) : def.defaults[f.key] ?? "";
    }
    const id = typeof r.id === "string" && /^[a-z0-9]{4,16}$/i.test(r.id) ? r.id : Math.random().toString(36).slice(2, 10);
    out.push({ id, type, props });
  }
  return out;
}

export type ThemeId = "hangat" | "laut" | "ceria" | "galeri";

export const THEMES: Record<
  ThemeId,
  { name: string; desc: string; vars: Record<string, string>; swatch: string[] }
> = {
  hangat: {
    name: "Benang Hangat",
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
      "--s-body": "'Plus Jakarta Sans Variable', system-ui, sans-serif",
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
      "--s-body": "'Plus Jakarta Sans Variable', system-ui, sans-serif",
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
      "--s-body": "'Plus Jakarta Sans Variable', system-ui, sans-serif",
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
      "--s-body": "'Plus Jakarta Sans Variable', system-ui, sans-serif",
      "--s-radius": "2px",
      "--s-display-weight": "400",
    },
  },
};

export const themeOf = (id: string) => THEMES[(id in THEMES ? id : "hangat") as ThemeId];
