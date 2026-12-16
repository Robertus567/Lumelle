import bcrypt from "bcryptjs";
import { defaultNav, defaultSite, makeBlock } from "./blocks";
import type { Lang } from "./i18n";
import { isoDate } from "./format";

type Query = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;

const id = () => crypto.randomUUID();
const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return isoDate(d);
};

type ShopSeed = Record<string, unknown>;

async function mkShop(query: Query, hash: string, email: string, name: string, shop: ShopSeed) {
  const uid = id();
  const sid = id();
  await query("insert into users (id, email, name, password_hash) values ($1,$2,$3,$4)", [uid, email, name, hash]);
  await query(
    `insert into shops (id, user_id, name, slug, tagline, city, whatsapp, instagram, hours_per_day, days_per_week, hourly_wage, published, theme, site)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::text::jsonb)`,
    [
      sid,
      uid,
      shop.name,
      shop.slug,
      shop.tagline,
      shop.city,
      shop.whatsapp,
      shop.instagram ?? "",
      shop.hours_per_day,
      shop.days_per_week,
      shop.hourly_wage,
      shop.published,
      shop.theme,
      JSON.stringify(shop.site),
    ]
  );
  return { uid, sid };
}

/** Data demo fiktif supaya juri bisa langsung mencoba. Semua nama & toko rekaan. */
export async function seedDemo(query: Query, reset = false) {
  if (reset) {
    // Hanya akun demo yang dibuat ulang; akun pengguna sungguhan tidak disentuh.
    await query(
      "delete from users where email in ('demo@lumelle.id','tuti@lumelle.id','ani@lumelle.id','knotte@lumelle.id','mochi@lumelle.id','hookia@lumelle.id')"
    );
  }
  const exists = await query("select 1 from users where email = 'demo@lumelle.id'");
  if (exists.length) return;

  const hash = bcrypt.hashSync("lumelle123", 10);
  await seedKaitKasih(query, { hash, email: "demo@lumelle.id", slug: "looma", published: true, suffix: "looma" });
  const mk = async (email: string, name: string, shop: ShopSeed) => (await mkShop(query, hash, email, name, shop)).sid;
  const tuti = await mk("tuti@lumelle.id", "Tuti Rahayu", {
    name: "Veloop",
    slug: "veloop",
    tagline: "Tas dan dompet rajut untuk sehari-hari",
    city: "Semarang",
    whatsapp: "081200000001",
    hours_per_day: 4,
    days_per_week: 5,
    hourly_wage: 10000,
    published: true,
    theme: "laut",
    site: defaultSite(),
  });
  const ani = await mk("ani@lumelle.id", "Ani Lestari", {
    name: "Purlie",
    slug: "purlie",
    tagline: "Amigurumi lucu dan gantungan kunci",
    city: "Ungaran",
    whatsapp: "081200000002",
    hours_per_day: 3,
    days_per_week: 6,
    hourly_wage: 10000,
    published: true,
    theme: "ceria",
    site: defaultSite(),
  });

  const knotte = await mk("knotte@lumelle.id", "Nadia Putri", {
    name: "Knotté",
    slug: "knotte",
    tagline: "Aksesori rajut minimalis untuk gaya harian",
    city: "Bandung",
    whatsapp: "081200000003",
    hours_per_day: 4,
    days_per_week: 5,
    hourly_wage: 12000,
    published: true,
    theme: "galeri",
    site: defaultSite(),
  });
  const mochi = await mk("mochi@lumelle.id", "Sekar Ayu", {
    name: "Mochi Yarn",
    slug: "mochi-yarn",
    tagline: "Amigurumi pastel serba imut",
    city: "Yogyakarta",
    whatsapp: "081200000004",
    hours_per_day: 5,
    days_per_week: 6,
    hourly_wage: 11000,
    published: true,
    theme: "ceria",
    site: defaultSite(),
  });
  const hookia = await mk("hookia@lumelle.id", "Bima Pratama", {
    name: "Hookia",
    slug: "hookia",
    tagline: "Bucket hat & cardigan rajut buatan tangan",
    city: "Surabaya",
    whatsapp: "081200000005",
    hours_per_day: 6,
    days_per_week: 5,
    hourly_wage: 13000,
    published: true,
    theme: "laut",
    site: defaultSite(),
  });

  for (const [sid, list] of [
    [knotte, [["Scrunchie Rajut Set", "aksesori", "Tiga ikat rambut rajut warna netral.", "krem, cokelat, hitam", "aksesori", 45000, 39000, 1.5, 12, false], ["Tote Bag Minimalis", "tas", "Tote rajut tebal dengan tali panjang.", "krem", "tas", 185000, 170000, 12, 2, true]]],
    [mochi, [["Amigurumi Kelinci Mochi", "boneka", "Kelinci pastel bulat yang empuk.", "pink, krem", "amigurumi", 95000, 85000, 5, 4, false], ["Gantungan Kunci Awan", "gantungan", "Awan mungil tersenyum.", "putih, biru muda", "gantungan", 25000, 22000, 1, 18, false]]],
    [hookia, [["Bucket Hat Rajut", "topi", "Topi bucket rajut yang adem untuk jalan-jalan.", "hijau, krem", "topi", 135000, 120000, 6, 5, false], ["Cardigan Granny Square", "pakaian", "Cardigan motif granny square, bisa pilih warna.", "warna-warni", "pakaian", 420000, 380000, 28, 0, true]]],
    [tuti, [["Dompet Koin Kerang", "dompet", "Dompet koin mungil dengan resleting.", "krem", "dompet", 45000, 39000, 2.5, 5, false], ["Tas Selempang Pantai", "tas", "Tas selempang ringan untuk jalan-jalan.", "putih, biru", "tas", 160000, 150000, 10, 1, true]]],
    [ani, [["Amigurumi Penyu", "boneka", "Penyu kecil berwarna hijau laut.", "hijau", "amigurumi", 75000, 66000, 4, 3, false], ["Gantungan Kunci Ikan Badut", "gantungan", "Ikan badut oranye-putih.", "oranye, putih", "gantungan", 22000, 19000, 1, 20, false]]],
  ] as const) {
    for (const p of list) {
      await query(
        `insert into products (id, shop_id, name, category, description, colors, tags, price, hpp, hours, stock, made_to_order)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [id(), sid, ...p]
      );
    }
  }
}

/**
 * Toko contoh "Looma" lengkap (produk, pesanan, stok, keuangan setahun, tim, tugas).
 * Dipakai untuk akun demo utama dan untuk "ruang coba" pribadi setiap pengunjung.
 */
export async function seedKaitKasih(
  query: Query,
  o: { hash: string; email: string; slug: string; published: boolean; suffix: string; lang?: Lang }
) {
  const en = o.lang === "en";
  const L = (idText: string, enText: string) => (en ? enText : idText);

  const lang: Lang = en ? "en" : "id";
  const rinaBlocks = [
    makeBlock("hero", {
      eyebrow: L("Rumah rajut kecil di Tembalang", "A little crochet house in Tembalang"),
      title: L("Rajutan tangan yang dibuat pelan-pelan, untuk dipeluk lama.", "Hand-crocheted slowly, made to be hugged for years."),
      subtitle: L("Boneka, tas, dan aksesori crochet bertema laut. Semua dirajut sendiri, bisa custom warna dan ukuran.", "Ocean-themed crochet dolls, bags and accessories. All made by hand, with custom colors and sizes."),
      cta: L("Lihat karya", "See our work"),
    }, lang),
    makeBlock("about", {
      title: L("Dari sela waktu menidurkan anak", "Made between bedtime stories"),
      body: L("Looma lahir tahun 2019 dari hobi merajut di sela mengurus rumah. Sekarang kami merajut bersama dua tetangga, memakai benang milk cotton yang lembut dan aman untuk anak-anak.", "Looma started in 2019 as a crochet hobby squeezed in between housework. Today we crochet together with two neighbours, using soft milk cotton yarn that is safe for children."),
      since: "2019",
    }, lang),
    makeBlock("catalog", undefined, lang),
    makeBlock("process", undefined, lang),
    makeBlock("testimonials", undefined, lang),
    makeBlock("faq", undefined, lang),
    makeBlock("order", undefined, lang),
    makeBlock("contact", undefined, lang),
  ];
  const rinaSite = {
    nav: makeBlock("navbar", { items: defaultNav(rinaBlocks, lang) }, lang),
    pages: [{ id: "home", name: L("Beranda", "Home"), path: "", desc: "", blocks: rinaBlocks }],
  };

  const { uid: rinaUid, sid: rina } = await mkShop(query, o.hash, o.email, "Rina Kartika", {
    name: "Looma",
    slug: o.slug,
    tagline: L("Boneka & tas crochet bertema laut, dirajut tangan di Semarang", "Ocean-themed crochet dolls & bags, handmade in Semarang"),
    city: "Semarang",
    whatsapp: "081200000000",
    instagram: "looma.demo",
    hours_per_day: 5,
    days_per_week: 6,
    hourly_wage: 12000,
    published: o.published,
    theme: "hangat",
    site: rinaSite,
  });
  const products: [string, string, string, string, string, number, number, number, number, boolean][] = [
    [L("Boneka Beruang Madu", "Honey Bear Doll"), "boneka", L("Beruang rajut setinggi 25 cm dari benang milk cotton yang lembut. Aman dipeluk anak dan nyaman jadi teman tidur.", "A 25 cm crochet bear made from soft milk cotton yarn. Safe for kids to hug and a cosy bedtime friend."), L("cokelat, krem", "brown, cream"), L("amigurumi, hadiah anak, beruang", "amigurumi, kids gift, bear"), 145000, 128000, 8, 2, false],
    [L("Tote Bag Ombak", "Wave Tote Bag"), "tas", L("Tas jinjing motif ombak dengan lapisan kain di dalam. Muat laptop 13 inci dan cukup kuat untuk belanja harian.", "A wave-pattern tote with a fabric lining. Fits a 13-inch laptop and is sturdy enough for daily shopping."), L("biru laut, putih", "navy, white"), L("tas rajut, tote, motif laut", "crochet bag, tote, ocean pattern"), 185000, 171000, 12, 1, true],
    [L("Gantungan Kunci Gurita", "Octopus Keychain"), "gantungan", L("Gurita mungil 7 cm dengan ring besi anti karat. Cocok untuk suvenir acara dan oleh-oleh.", "A tiny 7 cm octopus with a rust-proof ring. Great as event favours and souvenirs."), L("oranye, pink, tosca", "orange, pink, teal"), L("suvenir, gantungan kunci, gurita", "souvenir, keychain, octopus"), 25000, 21500, 1.2, 14, false],
    [L("Tatakan Gelas Kerang (isi 4)", "Seashell Coasters (set of 4)"), "tatakan", L("Empat tatakan gelas berbentuk kerang. Menyerap air dengan baik dan mudah dicuci.", "Four seashell-shaped coasters. Absorbent and easy to wash."), L("krem, salem", "cream, salmon"), L("tatakan, dapur, kerang", "coaster, kitchen, seashell"), 40000, 33000, 2, 6, false],
    [L("Bucket Hat Nelayan", "Fisherman Bucket Hat"), "topi", L("Topi bucket rajut dengan pinggiran kaku. Bisa custom ukuran lingkar kepala.", "A crochet bucket hat with a firm brim. Head size can be customised."), L("hijau mint, krem", "mint green, cream"), L("topi rajut, bucket hat", "crochet hat, bucket hat"), 120000, 102000, 7, 0, true],
    [L("Buket Tulip Rajut", "Crochet Tulip Bouquet"), "bunga", L("Lima tangkai tulip rajut yang tidak layu. Pilihan hadiah wisuda dan ulang tahun.", "Five crochet tulips that never wilt. A lovely graduation or birthday gift."), L("merah muda, kuning", "pink, yellow"), L("buket, wisuda, hadiah", "bouquet, graduation, gift"), 95000, 84000, 5, 3, false],
  ];
  const pid: string[] = [];
  for (const p of products) {
    const i = id();
    pid.push(i);
    await query(
      `insert into products (id, shop_id, name, category, description, colors, tags, price, hpp, hours, stock, made_to_order)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [i, rina, ...p]
    );
  }
  const orders: [string, string, string, string, number, number, number, number | null, string, string, boolean][] = [
    ["Sinta", "0812xxxx (WA)", L("Boneka Beruang Madu warna krem", "Honey Bear Doll in cream"), L("Untuk kado ulang tahun anak, tambahkan pita merah di leher.", "A birthday gift for a child, please add a red ribbon around the neck."), 1, 145000, 8, 3, "dikerjakan", "web", true],
    ["Bagus", "@bagus.ig", L("Tote Bag Ombak navy", "Wave Tote Bag in navy"), L("Minta lapisan dalam warna kuning.", "Would like a yellow inner lining."), 1, 185000, 12, 9, "baru", "chat", false],
    [L("Kantor Notaris Wulan", "Wulan Notary Office"), "0813xxxx (WA)", L("Gantungan Kunci Gurita", "Octopus Keychain"), L("Suvenir ulang tahun kantor, warna tosca semua.", "Office anniversary souvenirs, all in teal."), 20, 460000, 24, 12, "baru", "manual", false],
    ["Maya", "0857xxxx (WA)", L("Buket Tulip Rajut", "Crochet Tulip Bouquet"), L("Untuk wisuda, 5 tangkai merah muda.", "For a graduation, 5 pink stems."), 1, 95000, 5, 1, "siap", "web", true],
    ["Rudi", "0821xxxx (WA)", L("Bucket Hat Nelayan", "Fisherman Bucket Hat"), L("Lingkar kepala 58 cm, warna mint.", "Head size 58 cm, mint color."), 1, 120000, 7, -6, "selesai", "web", true],
    ["Lia", "0819xxxx (WA)", L("Tatakan Gelas Kerang", "Seashell Coasters"), L("2 set, warna salem.", "2 sets, salmon color."), 2, 80000, 4, -12, "selesai", "manual", true],
  ];
  const oid: string[] = [];
  for (const o of orders) {
    const i = id();
    oid.push(i);
    const prod = products.findIndex((p) => o[2].startsWith(p[0].replace(/ \(.*\)$/, "")));
    await query(
      `insert into orders (id, shop_id, customer_name, customer_contact, title, details, quantity, price_total, est_hours, due_date, status, source, paid, created_at, product_id, stock_used)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13, now() - interval '3 days', $14, $15)`,
      [i, rina, o[0], o[1], o[2], o[3], o[4], o[5], o[6], o[7] === null ? null : day(o[7]), o[8], o[9], o[10], prod >= 0 ? pid[prod] : null, o[8] === "selesai"]
    );
    if (o[10] && o[5] > 0) {
      await query(`insert into transactions (id, shop_id, kind, amount, note, tx_date, order_id, category) values ($1,$2,'masuk',$3,$4,$5,$6,'Penjualan')`, [
        id(), rina, o[5], `${o[2]} — ${o[0]}`, day(Math.min(0, (o[7] ?? 0) - 1)), i,
      ]);
    }
  }

  const PACK = L("pak", "pack");
  const materials: [string, string, string, number, number, number, string][] = [
    ["Milk cotton", L("Biru laut", "Navy"), "gulung", 6, 3, 15000, "bahan"],
    ["Milk cotton", L("Krem", "Cream"), "gulung", 2, 3, 15000, "bahan"],
    ["Milk cotton", L("Tosca", "Teal"), "gulung", 9, 4, 15000, "bahan"],
    [L("Dakron isian", "Polyester stuffing"), L("Putih", "White"), "kg", 0.6, 0.5, 38000, "bahan"],
    [L("Mata boneka 10 mm", "Safety eyes 10 mm"), L("Hitam", "Black"), "pasang", 30, 10, 1000, "bahan"],
    [L("Ring gantungan kunci", "Keychain ring"), L("Perak", "Silver"), "pcs", 8, 20, 700, "bahan"],
    [L("Kotak kemasan kraft", "Kraft gift box"), L("Cokelat", "Brown"), PACK, 3, 2, 18000, "bahan"],
    [L("Hakpen (jarum rajut) 3 mm", "Crochet hook 3 mm"), "", "buah", 4, 2, 12000, "alat"],
    [L("Gunting benang", "Yarn scissors"), "", "buah", 2, 1, 15000, "alat"],
    [L("Penanda tusukan", "Stitch markers"), L("Warna-warni", "Assorted colors"), "set", 1, 1, 10000, "alat"],
  ];
  const mid: string[] = [];
  for (const m of materials) {
    const i = id();
    mid.push(i);
    await query(
      `insert into materials (id, shop_id, name, color, unit, qty, min_qty, price_per_unit, kind) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [i, rina, ...m]
    );
  }
  // Resep bahan per buah produk (indeks produk -> [indeks bahan, jumlah])
  const recipes: [number, [number, number][]][] = [
    [0, [[1, 3], [3, 0.15], [4, 1], [6, 0.1]]], // beruang: krem 3 gulung, dakron, mata, kemasan
    [1, [[0, 4], [6, 0.1]]], // tote: biru laut 4 gulung
    [2, [[2, 0.2], [3, 0.01], [4, 1], [5, 1]]], // gurita: tosca, dakron, mata, ring
    [3, [[1, 0.5]]], // tatakan: krem
    [4, [[2, 3]]], // bucket hat: tosca
    [5, [[1, 1], [6, 0.1]]], // buket: krem + kemasan
  ];
  for (const [pi, rows] of recipes)
    for (const [mi, qty] of rows)
      await query("insert into product_materials (product_id, material_id, qty) values ($1,$2,$3)", [pid[pi], mid[mi], qty]);
  await query(`insert into shop_options (shop_id, kind, name) values ($1,'satuan',$2), ($1,'kategori',$3)`, [rina, PACK, L("gantungan tas", "bag charms")]);

  // Riwayat keuangan setahun (fiktif) supaya grafik & filter bisa dicoba.
  const tx: [string, number, string, number, string][] = [
    ["masuk", 290000, L("Bazar UMKM kampus", "Campus small-business bazaar"), -18, "Bazar"],
    ["masuk", 435000, L("Titip jual toko oleh-oleh", "Consignment at a souvenir shop"), -25, "Titip jual"],
    ["keluar", 150000, L("Kulakan milk cotton 10 gulung", "Restock milk cotton, 10 skeins"), -20, "Bahan & alat"],
    ["keluar", 38000, L("Dakron 1 kg", "Polyester stuffing 1 kg"), -14, "Bahan & alat"],
    ["keluar", 25000, L("Plastik kemasan & label", "Packaging bags & labels"), -9, "Kemasan"],
    ["keluar", 18000, L("Ongkir bahan dari Solo", "Shipping for materials from Solo"), -5, "Ongkos kirim"],
    ["masuk", 60000, L("DP Tote Bag — Bagus", "Tote Bag down payment — Bagus"), -1, "Uang muka (DP)"],
  ];
  const seedRand = (n: number) => {
    const x = Math.sin(n * 9301 + 49297) * 233280;
    return x - Math.floor(x);
  };
  for (let m = 1; m <= 11; m++) {
    const base = -m * 30;
    tx.push(["masuk", 300000 + Math.round(seedRand(m) * 9) * 50000, L("Penjualan bulanan (rekap)", "Monthly sales (summary)"), base - 3, "Penjualan"]);
    tx.push(["masuk", 80000 + Math.round(seedRand(m + 50) * 6) * 20000, L("Pesanan custom", "Custom orders"), base - 12, "Penjualan"]);
    tx.push(["keluar", 120000 + Math.round(seedRand(m + 99) * 5) * 30000, L("Kulakan benang", "Yarn restock"), base - 6, "Bahan & alat"]);
    tx.push(["keluar", 20000 + Math.round(seedRand(m + 7) * 4) * 5000, L("Kemasan & label", "Packaging & labels"), base - 15, "Kemasan"]);
    if (m % 3 === 0) tx.push(["keluar", 150000, L("Upah bantu merajut", "Crochet helper wages"), base - 20, "Gaji & upah"]);
  }
  for (const t of tx) {
    await query(`insert into transactions (id, shop_id, kind, amount, note, tx_date, category) values ($1,$2,$3,$4,$5,$6,$7)`, [
      id(),
      rina,
      t[0],
      t[1],
      t[2],
      day(t[3]),
      t[4],
    ]);
  }

  // Tim: dua karyawan dengan akses berbeda
  const sari = id();
  const dimas = id();
  await query(
    `insert into members (id, shop_id, name, username, password_hash, title, phone, perms) values
     ($1,$3,'Sari Wulandari','sari.' || $7::text,$4,$8,'081200000011',$5::text::jsonb),
     ($2,$3,'Dimas Pratama','dimas.' || $7::text,$4,$9,'081200000012',$6::text::jsonb)`,
    [
      sari,
      dimas,
      rina,
      o.hash,
      JSON.stringify(["pesanan.lihat", "produk.lihat", "persediaan.lihat", "persediaan.pakai", "tugas.daftar"]),
      JSON.stringify(["pesanan.lihat", "pesanan.kelola", "pesanan.bayar", "produk.lihat", "produk.kelola", "persediaan.lihat", "persediaan.pakai", "persediaan.kulakan", "tugas.daftar", "tugas.atur", "website.ubah"]),
      o.suffix,
      L("Perajut", "Crocheter"),
      L("Admin pesanan", "Order admin"),
    ]
  );
  // oid: 0 Sinta beruang (dikerjakan), 1 Bagus tote (baru), 2 Notaris gurita x20 (baru), 3 Maya tulip (siap), 4 Rudi hat (selesai)
  const tasks: [string, string, number, number, string, string, number | null][] = [
    [oid[0], sari, 1, 3, "proses", L("Pita merah di leher, jangan lupa label nama.", "Red ribbon on the neck, don't forget the name tag."), null],
    [oid[2], sari, 8, 10, "todo", L("Warna tosca semua. Ring perak ada di lemari.", "All in teal. The silver rings are in the cupboard."), null],
    [oid[2], dimas, 6, 10, "todo", "", null],
    [oid[2], "owner", 6, 10, "proses", "", null],
    [oid[3], sari, 1, 1, "selesai", "", -1],
    [oid[4], sari, 1, -6, "selesai", "", -7],
    [oid[5], dimas, 2, -12, "selesai", "", -13],
  ];
  for (const t of tasks) {
    await query(
      `insert into tasks (id, shop_id, order_id, assignee_id, quantity, due_date, status, note, created_by, started_at, done_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,'owner', case when $7 <> 'todo' then now() - interval '2 days' end, $9::date)`,
      [id(), rina, t[0], t[1], t[2], day(t[3]), t[4], t[5], t[6] === null ? null : day(t[6])]
    );
  }
  void pid;
  return { userId: rinaUid, shopId: rina, staffId: sari };
}
