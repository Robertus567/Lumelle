"use server";
import { requireShop, guard } from "../auth";
import { DEFAULT_CATEGORIES, cleanOption } from "../options";
import { askGemini, aiUsageToday, S } from "../gemini";
import { parseCostText, parseOrderText, type ParsedOrder } from "../parse";
import type { CostItem } from "../pricing";
import { q } from "../db";
import { isoDate } from "../format";
import { getLang } from "../i18n-server";
import { trMsg } from "../msg";

const EN_OUT = " PENTING: tulis semua teks keluaran dalam BAHASA INGGRIS yang sederhana dan alami (kecuali nilai enum/kategori yang ditentukan, biarkan persis).";

type Src = "ai" | "cache" | "hemat";
type Out<T> = { data: T; source: Src; note?: string };

export async function getAiStatus() {
  const shop = await requireShop();
  const u = await aiUsageToday(shop.id);
  return { enabled: !!process.env.GEMINI_API_KEY, ...u };
}

/* 1. Harga Adil: ketikan bebas -> daftar bahan (AI hanya membaca, hitungan oleh kode) */
export async function aiReadCosts(text: string): Promise<Out<{ items: CostItem[]; units: number; hoursPerUnit: number }>> {
  const actor = await guard("harga.pakai");
  if (!actor) throw new Error("Akses ditolak");
  const lang = await getLang();
  const en = lang === "en";
  const shop = actor.shop;
  const input = text.trim().slice(0, 800);
  const local = parseCostText(input);
  const r = await askGemini<{ items: CostItem[]; units: number; total_hours: number }>({
    shopId: shop.id,
    feature: "biaya",
    system:
      "Kamu membaca catatan belanja pengrajin handmade berbahasa Indonesia santai. Ambil setiap bahan beserta jumlah, satuan, dan TOTAL harga bahan itu dalam rupiah (angka bulat, '15rb' = 15000, '2 gulung @15rb' = 30000). units = jumlah produk jadi dari bahan tersebut (default 1). total_hours = total jam kerja yang disebut (0 jika tidak ada). Jangan mengarang bahan yang tidak disebut.",
    parts: [{ text: input }],
    schema: S.obj({
      items: S.arr(S.obj({ name: S.str(), qty: S.num(), unit: S.str(), price: S.int("total rupiah") })),
      units: S.int(),
      total_hours: S.num(),
    }),
    maxTokens: 500,
  });
  if (r.ok && Array.isArray(r.data.items)) {
    const units = Math.max(1, Math.round(r.data.units || 1));
    return {
      data: {
        items: r.data.items.filter((i) => i && i.price > 0).slice(0, 20),
        units,
        hoursPerUnit: Math.round(((r.data.total_hours || 0) / units) * 100) / 100,
      },
      source: r.source,
    };
  }
  return { data: local, source: "hemat", note: r.ok ? undefined : trMsg(r.message, lang) };
}

/* 2. Lembar Produk dari Foto: satu foto kecil -> semua isian kartu katalog sekaligus */
export type PhotoSheet = {
  name: string;
  category: string;
  description: string;
  colors: string;
  tags: string;
  difficulty: "mudah" | "sedang" | "sulit";
  est_hours: number;
  care: string;
};

export async function aiProductFromPhoto(dataUrl: string, hint: string, categories: string[] = []): Promise<Out<PhotoSheet | null>> {
  const actor = await guard("produk.kelola");
  if (!actor) throw new Error("Akses ditolak");
  const lang = await getLang();
  const en = lang === "en";
  const shop = actor.shop;
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m || m[2].length > 400_000) {
    return { data: null, source: "hemat", note: en ? "The photo is invalid or too large." : "Foto tidak valid atau terlalu besar." };
  }
  const cats = Array.from(new Set([...DEFAULT_CATEGORIES, ...categories.map(cleanOption).filter(Boolean)])).slice(0, 40);
  const r = await askGemini<PhotoSheet>({
    cacheKeyExtra: lang + cats.join(","),
    shopId: shop.id,
    feature: "foto",
    kind: "vision",
    system:
      `Kamu asisten katalog untuk pengrajin handmade Indonesia. Lihat foto karya kerajinan tangan lalu isi lembar produk dalam Bahasa Indonesia yang hangat, jujur, tidak berlebihan, tanpa emoji. Deskripsi 2–3 kalimat untuk pembeli (bahan yang terlihat, ukuran perkiraan, kegunaan). category salah satu: ${cats.join(", ")}. tags 3–5 kata kunci dipisah koma. est_hours perkiraan jam pengerjaan untuk satu buah. Jika foto bukan karya kerajinan atau produk buatan tangan, isi name dengan '${en ? "Not a handmade piece" : "Bukan karya handmade"}'.` + (en ? EN_OUT : ""),
    parts: [
      { inlineData: { mimeType: m[1], data: m[2] } },
      { text: hint ? `Catatan pengrajin: ${hint.slice(0, 200)}` : en ? "Fill in the product sheet." : "Isi lembar produk." },
    ],
    schema: S.obj({
      name: S.str(),
      category: S.enum(cats),
      description: S.str(),
      colors: S.str(),
      tags: S.str(),
      difficulty: S.enum(["mudah", "sedang", "sulit"]),
      est_hours: S.num(),
      care: S.str("cara merawat singkat"),
    }),
    maxTokens: 450,
  });
  if (r.ok) return { data: r.data, source: r.source };
  return { data: null, source: "hemat", note: trMsg(r.message, lang) };
}

/* 3. Rapikan chat WA -> kartu pesanan */
export async function aiReadOrderChat(text: string): Promise<Out<ParsedOrder>> {
  const actor = await guard("pesanan.kelola");
  if (!actor) throw new Error("Akses ditolak");
  const lang = await getLang();
  const en = lang === "en";
  const shop = actor.shop;
  const input = text.trim().slice(0, 1200);
  const local = parseOrderText(input);
  const today = isoDate(new Date());
  const r = await askGemini<ParsedOrder>({
    shopId: shop.id,
    feature: "chat",
    cacheKeyExtra: lang + today,
    system: `Hari ini ${today}. Kamu merapikan chat pesanan produk handmade (Bahasa Indonesia santai) menjadi kartu pesanan. customer_name: nama pemesan jika disebut, kosong jika tidak. title: produk + warna singkat. quantity: angka. colors: warna dipisah koma. due_date: format YYYY-MM-DD atau kosong jika tidak disebut. details: ringkasan permintaan khusus (ukuran, warna, catatan) maksimal 2 kalimat. Jangan mengarang data pribadi.` + (en ? EN_OUT : ""),
    parts: [{ text: input }],
    schema: S.obj({
      customer_name: S.str(),
      title: S.str(),
      quantity: S.int(),
      colors: S.str(),
      due_date: S.str(),
      details: S.str(),
    }),
    maxTokens: 350,
  });
  if (r.ok) {
    const d = r.data;
    return {
      data: {
        customer_name: d.customer_name || local.customer_name,
        title: d.title || local.title,
        quantity: Math.max(1, Math.round(d.quantity || local.quantity)),
        colors: d.colors || local.colors,
        due_date: /^\d{4}-\d{2}-\d{2}$/.test(d.due_date || "") ? d.due_date : local.due_date,
        details: d.details || local.details,
      },
      source: r.source,
    };
  }
  return { data: local, source: "hemat", note: trMsg(r.message, lang) };
}

/* 4. Tulis profil toko untuk Website (sekali, lalu disimpan di blok) */
export type ProfileCopy = { eyebrow: string; title: string; subtitle: string; about_title: string; about_body: string };

export async function aiWriteProfile(answers: { since: string; special: string; buyers: string; tone: string }): Promise<Out<ProfileCopy>> {
  const actor = await guard("website.ubah");
  if (!actor) throw new Error("Akses ditolak");
  const lang = await getLang();
  const en = lang === "en";
  const shop = actor.shop;
  const a = {
    since: answers.since.slice(0, 60),
    special: answers.special.slice(0, 300),
    buyers: answers.buyers.slice(0, 200),
    tone: answers.tone.slice(0, 30),
  };
  const fallback: ProfileCopy = en
    ? {
        eyebrow: `Handmade in ${shop.city || "our home"}`,
        title: `${shop.name}: made with patience, made to last.`,
        subtitle: a.special ? `${a.special.replace(/\.$/, "")}. Custom colours and sizes available.` : "Every piece is handmade one by one, with custom colours and sizes available.",
        about_title: a.since ? `Making since ${a.since}` : "Our story",
        about_body: `${shop.name} began with a love of handcraft.${a.special ? " " + a.special.replace(/\.$/, "") + "." : ""}${a.buyers ? ` Our pieces are often chosen for ${a.buyers.replace(/\.$/, "")}.` : ""} Every order is made by hand and checked before it ships.`,
      }
    : {
    eyebrow: `Buatan tangan dari ${shop.city || "rumah kami"}`,
    title: `${shop.name}: dibuat dengan sabar, untuk dipakai lama.`,
    subtitle: a.special ? `${a.special.replace(/\.$/, "")}. Bisa custom warna dan ukuran.` : "Setiap karya dibuat tangan satu per satu dan bisa custom warna serta ukuran.",
    about_title: a.since ? `Berkarya sejak ${a.since}` : "Cerita kami",
    about_body: `${shop.name} berawal dari kecintaan pada kerajinan tangan.${a.special ? " " + a.special.replace(/\.$/, "") + "." : ""}${a.buyers ? ` Karya kami banyak dipilih untuk ${a.buyers.replace(/\.$/, "")}.` : ""} Setiap pesanan dikerjakan dengan tangan dan dicek sebelum dikirim.`,
  };
  const r = await askGemini<ProfileCopy>({
    shopId: shop.id,
    feature: "profil",
    cacheKeyExtra: lang + shop.name + shop.city,
    system:
      "Kamu penulis profil usaha kecil. Tulis teks website untuk toko handmade dalam Bahasa Indonesia yang hangat, konkret, dan jujur. Hindari klise seperti 'kualitas terbaik', 'terpercaya', 'nomor satu', dan jangan memakai emoji. eyebrow ≤ 6 kata. title ≤ 12 kata. subtitle ≤ 25 kata. about_title ≤ 6 kata. about_body 3–4 kalimat." + (en ? EN_OUT : ""),
    parts: [
      {
        text: `Nama toko: ${shop.name}\nKota: ${shop.city || "-"}\nMulai berkarya: ${a.since || "-"}\nYang spesial: ${a.special || "-"}\nPembeli biasanya: ${a.buyers || "-"}\nGaya bahasa: ${a.tone || "hangat"}`,
      },
    ],
    schema: S.obj({ eyebrow: S.str(), title: S.str(), subtitle: S.str(), about_title: S.str(), about_body: S.str() }),
    maxTokens: 450,
  });
  if (r.ok) return { data: r.data, source: r.source };
  return { data: fallback, source: "hemat", note: trMsg(r.message, lang) };
}

/* 5. Saran mingguan dari angka toko (cache per minggu) */
export type Advice = { headline: string; tips: { title: string; body: string }[] };

export async function aiWeeklyAdvice(): Promise<Out<Advice>> {
  const actor = await guard("owner");
  if (!actor) throw new Error("Akses ditolak");
  const lang = await getLang();
  const en = lang === "en";
  const shop = actor.shop;
  const [stats] = await q<{ active: number; late: number; unpaid: number; low: number; income: number; expense: number; products: number; underpriced: number }>(
    `select
      (select count(*) from orders where shop_id=$1 and status in ('baru','dikerjakan'))::int as active,
      (select count(*) from orders where shop_id=$1 and status in ('baru','dikerjakan') and due_date < current_date)::int as late,
      (select count(*) from orders where shop_id=$1 and status in ('siap','selesai') and paid = false)::int as unpaid,
      (select count(*) from materials where shop_id=$1 and qty <= min_qty)::int as low,
      (select coalesce(sum(amount),0) from transactions where shop_id=$1 and kind='masuk' and tx_date >= current_date - 30)::int as income,
      (select coalesce(sum(amount),0) from transactions where shop_id=$1 and kind='keluar' and tx_date >= current_date - 30)::int as expense,
      (select count(*) from products where shop_id=$1)::int as products,
      (select count(*) from products where shop_id=$1 and hpp > 0 and price < hpp)::int as underpriced`,
    [shop.id]
  );
  const tips: Advice["tips"] = [];
  if (stats.underpriced) tips.push({ title: (en ? "Some prices are below cost" : "Ada harga di bawah modal"), body: (en ? `${stats.underpriced} product(s) sell for less than their cost. Open Fair Price and update the price.` : `${stats.underpriced} produk dijual lebih murah dari harga pokoknya. Buka Harga Adil dan perbarui harganya.`) });
  if (stats.late) tips.push({ title: (en ? "Orders past their deadline" : "Pesanan melewati tenggat"), body: (en ? `${stats.late} order(s) are past the promised date. Tell the buyer first and offer an honest new date.` : `${stats.late} pesanan sudah lewat tanggal janji. Kabari pembeli lebih dulu dan tawarkan tanggal baru yang jujur.`) });
  if (stats.low) tips.push({ title: (en ? "Materials running low" : "Bahan hampir habis"), body: (en ? `${stats.low} inventory item(s) are below the safe level. Restock now so orders aren't delayed.` : `${stats.low} barang di persediaan di bawah batas aman. Kulakan sekarang supaya pesanan tidak tertunda.`) });
  if (stats.unpaid) tips.push({ title: (en ? "Unpaid bills" : "Tagihan belum lunas"), body: (en ? `${stats.unpaid} order(s) are finished but not yet paid. Send a polite reminder on WhatsApp.` : `${stats.unpaid} pesanan sudah jadi tapi belum dibayar. Kirim pengingat sopan lewat WhatsApp.`) });
  if (stats.active === 0) tips.push({ title: (en ? "Order board is empty" : "Papan pesanan kosong"), body: (en ? "Share your shop website link in WhatsApp groups and your status to get new orders." : "Bagikan link website tokomu ke grup WhatsApp dan status supaya ada pesanan baru.") });
  const fallback: Advice = {
    headline: tips.length ? (en ? "Here's what needs attention most this week" : "Ini yang paling perlu diurus minggu ini") : (en ? "Your shop is in good shape this week" : "Tokomu dalam kondisi baik minggu ini"),
    tips: tips.length ? tips.slice(0, 3) : [{ title: (en ? "Keep up the rhythm" : "Pertahankan ritme"), body: (en ? "All orders are on time and stock is fine. Try adding one new product to the catalogue." : "Semua pesanan tepat waktu dan stok aman. Coba tambahkan satu produk baru ke katalog.") }],
  };
  const week = isoDate(new Date()).slice(0, 8) + String(Math.ceil(new Date().getDate() / 7));
  const r = await askGemini<Advice>({
    shopId: shop.id,
    feature: "saran",
    cacheKeyExtra: lang + week + shop.id,
    system:
      "Kamu pendamping usaha untuk pengrajin handmade rumahan. Dari angka berikut, beri judul singkat dan maksimal 3 saran yang sangat konkret dan bisa dikerjakan minggu ini. Bahasa Indonesia sederhana, ramah, tanpa istilah bisnis rumit, tanpa emoji. Setiap body maksimal 2 kalimat." + (en ? EN_OUT : ""),
    parts: [
      {
        text: `Pesanan aktif: ${stats.active}\nTerlambat: ${stats.late}\nSudah jadi tapi belum dibayar: ${stats.unpaid}\nBahan hampir habis: ${stats.low}\nPemasukan 30 hari: Rp${stats.income}\nPengeluaran 30 hari: Rp${stats.expense}\nJumlah produk: ${stats.products}\nProduk di bawah harga pokok: ${stats.underpriced}`,
      },
    ],
    schema: S.obj({ headline: S.str(), tips: S.arr(S.obj({ title: S.str(), body: S.str() })) }),
    maxTokens: 400,
  });
  if (r.ok && Array.isArray(r.data.tips)) return { data: { headline: r.data.headline, tips: r.data.tips.slice(0, 3) }, source: r.source };
  return { data: fallback, source: "hemat", note: r.ok ? undefined : trMsg(r.message, lang) };
}
