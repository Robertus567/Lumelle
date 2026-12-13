/** Blok-blok Website Toko. Disimpan sebagai array JSON di kolom shops.site. */

export type BlockType =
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

export type FieldDef = { key: string; label: string; kind: "text" | "textarea" | "select"; hint?: string; options?: { value: string; label: string }[] };

export type BlockGroup = "Pembuka" | "Cerita" | "Jualan" | "Info";

const LINK_OPTIONS = [
  { value: "katalog", label: "Ke bagian Katalog" },
  { value: "pesan", label: "Ke formulir pesan" },
  { value: "kontak", label: "Ke bagian Kontak" },
  { value: "wa", label: "Chat WhatsApp toko" },
];

export const BLOCK_DEFS: Record<
  BlockType,
  { label: string; desc: string; group: BlockGroup; fields: FieldDef[]; defaults: Record<string, string> }
> = {
  hero: {
    label: "Sampul",
    desc: "Judul besar dan ajakan di bagian paling atas",
    group: "Pembuka",
    fields: [
      { key: "eyebrow", label: "Teks kecil di atas judul", kind: "text" },
      { key: "title", label: "Judul utama", kind: "textarea" },
      { key: "subtitle", label: "Kalimat pendukung", kind: "textarea" },
      { key: "cta", label: "Tulisan tombol", kind: "text" },
    ],
    defaults: {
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
      { key: "title", label: "Judul", kind: "text" },
      { key: "body", label: "Cerita", kind: "textarea" },
      { key: "since", label: "Berkarya sejak", kind: "text", hint: "Contoh: 2019" },
    ],
    defaults: {
      title: "Dari hobi jadi karya",
      body: "Semuanya dimulai dari hobi di sela waktu luang. Sekarang setiap karya kami buat dengan tangan, memakai bahan pilihan, dan dicek satu per satu sebelum sampai ke tanganmu.",
      since: "2020",
    },
  },
  catalog: {
    label: "Katalog",
    desc: "Produk diambil otomatis dari menu Produk",
    group: "Jualan",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "subtitle", label: "Keterangan", kind: "text" },
    ],
    defaults: { title: "Karya pilihan", subtitle: "Bisa dipesan dengan warna dan ukuran sesuai keinginan." },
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
    desc: "WhatsApp, Instagram, dan kota",
    group: "Info",
    fields: [
      { key: "title", label: "Judul", kind: "text" },
      { key: "note", label: "Catatan", kind: "textarea" },
    ],
    defaults: { title: "Mampir & ngobrol", note: "Balasan paling cepat lewat WhatsApp, setiap hari pukul 08.00–20.00." },
  },
  faq: {
    label: "Tanya Jawab",
    desc: "Pertanyaan yang sering muncul",
    group: "Info",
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
      a1: "Tergantung ukuran. Karya kecil sekitar 3–5 hari kerja, yang besar sekitar 1–2 minggu.",
      q2: "Bisa pilih warna sendiri?",
      a2: "Bisa. Kirim contoh warna, kami carikan bahan yang paling mendekati.",
      q3: "Bagaimana cara merawatnya?",
      a3: "Simpan di tempat kering dan teduh. Cara merawat khusus kami sertakan di setiap paket.",
    },
  },
  announce: {
    label: "Pengumuman",
    desc: "Pita kecil untuk info promo atau libur",
    group: "Pembuka",
    fields: [
      { key: "text", label: "Isi pengumuman", kind: "text" },
      { key: "button", label: "Tulisan tautan", kind: "text", hint: "Kosongkan kalau tidak perlu tautan" },
      { key: "target", label: "Tautan menuju", kind: "select", options: LINK_OPTIONS },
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
      { key: "target", label: "Tombol menuju", kind: "select", options: LINK_OPTIONS },
    ],
    defaults: {
      title: "Punya ide hadiah sendiri?",
      subtitle: "Ceritakan saja, kami bantu wujudkan jadi karya.",
      button: "Chat sekarang",
      target: "wa",
    },
  },
};

export const BLOCK_ORDER: BlockType[] = ["hero", "announce", "about", "text", "features", "stats", "process", "catalog", "gallery", "testimonials", "cta", "order", "faq", "contact"];
export const BLOCK_GROUPS: BlockGroup[] = ["Pembuka", "Cerita", "Jualan", "Info"];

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
      if (f.kind === "select") {
        props[f.key] = typeof v === "string" && f.options?.some((o) => o.value === v) ? v : def.defaults[f.key] ?? f.options?.[0]?.value ?? "";
        continue;
      }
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
