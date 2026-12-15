import bcrypt from "bcryptjs";
import { defaultSite, makeBlock } from "./blocks";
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
  o: { hash: string; email: string; slug: string; published: boolean; suffix: string }
) {

  const rinaSite = [
    makeBlock("hero", {
      eyebrow: "Rumah rajut kecil di Tembalang",
      title: "Rajutan tangan yang dibuat pelan-pelan, untuk dipeluk lama.",
      subtitle: "Boneka, tas, dan aksesori crochet bertema laut. Semua dirajut sendiri, bisa custom warna dan ukuran.",
      cta: "Lihat karya",
    }),
    makeBlock("about", {
      title: "Dari sela waktu menidurkan anak",
      body: "Looma lahir tahun 2019 dari hobi merajut di sela mengurus rumah. Sekarang kami merajut bersama dua tetangga, memakai benang milk cotton yang lembut dan aman untuk anak-anak.",
      since: "2019",
    }),
    makeBlock("catalog"),
    makeBlock("process"),
    makeBlock("testimonials"),
    makeBlock("faq"),
    makeBlock("order"),
    makeBlock("contact"),
  ];

  const { uid: rinaUid, sid: rina } = await mkShop(query, o.hash, o.email, "Rina Kartika", {
    name: "Looma",
    slug: o.slug,
    tagline: "Boneka & tas crochet bertema laut, dirajut tangan di Semarang",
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
    ["Boneka Beruang Madu", "boneka", "Beruang rajut setinggi 25 cm dari benang milk cotton yang lembut. Aman dipeluk anak dan nyaman jadi teman tidur.", "cokelat, krem", "amigurumi, hadiah anak, beruang", 145000, 128000, 8, 2, false],
    ["Tote Bag Ombak", "tas", "Tas jinjing motif ombak dengan lapisan kain di dalam. Muat laptop 13 inci dan cukup kuat untuk belanja harian.", "biru laut, putih", "tas rajut, tote, motif laut", 185000, 171000, 12, 1, true],
    ["Gantungan Kunci Gurita", "gantungan", "Gurita mungil 7 cm dengan ring besi anti karat. Cocok untuk suvenir acara dan oleh-oleh.", "oranye, pink, tosca", "suvenir, gantungan kunci, gurita", 25000, 21500, 1.2, 14, false],
    ["Tatakan Gelas Kerang (isi 4)", "tatakan", "Empat tatakan gelas berbentuk kerang. Menyerap air dengan baik dan mudah dicuci.", "krem, salem", "tatakan, dapur, kerang", 40000, 33000, 2, 6, false],
    ["Bucket Hat Nelayan", "topi", "Topi bucket rajut dengan pinggiran kaku. Bisa custom ukuran lingkar kepala.", "hijau mint, krem", "topi rajut, bucket hat", 120000, 102000, 7, 0, true],
    ["Buket Tulip Rajut", "bunga", "Lima tangkai tulip rajut yang tidak layu. Pilihan hadiah wisuda dan ulang tahun.", "merah muda, kuning", "buket, wisuda, hadiah", 95000, 84000, 5, 3, false],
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
    ["Sinta", "0812xxxx (WA)", "Boneka Beruang Madu warna krem", "Untuk kado ulang tahun anak, tambahkan pita merah di leher.", 1, 145000, 8, 3, "dikerjakan", "web", true],
    ["Bagus", "@bagus.ig", "Tote Bag Ombak navy", "Minta lapisan dalam warna kuning.", 1, 185000, 12, 9, "baru", "chat", false],
    ["Kantor Notaris Wulan", "0813xxxx (WA)", "Gantungan Kunci Gurita", "Suvenir ulang tahun kantor, warna tosca semua.", 20, 460000, 24, 12, "baru", "manual", false],
    ["Maya", "0857xxxx (WA)", "Buket Tulip Rajut", "Untuk wisuda, 5 tangkai merah muda.", 1, 95000, 5, 1, "siap", "web", true],
    ["Rudi", "0821xxxx (WA)", "Bucket Hat Nelayan", "Lingkar kepala 58 cm, warna mint.", 1, 120000, 7, -6, "selesai", "web", true],
    ["Lia", "0819xxxx (WA)", "Tatakan Gelas Kerang", "2 set, warna salem.", 2, 80000, 4, -12, "selesai", "manual", true],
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

  const materials: [string, string, string, number, number, number, string][] = [
    ["Milk cotton", "Biru laut", "gulung", 6, 3, 15000, "bahan"],
    ["Milk cotton", "Krem", "gulung", 2, 3, 15000, "bahan"],
    ["Milk cotton", "Tosca", "gulung", 9, 4, 15000, "bahan"],
    ["Dakron isian", "Putih", "kg", 0.6, 0.5, 38000, "bahan"],
    ["Mata boneka 10 mm", "Hitam", "pasang", 30, 10, 1000, "bahan"],
    ["Ring gantungan kunci", "Perak", "pcs", 8, 20, 700, "bahan"],
    ["Kotak kemasan kraft", "Cokelat", "pak", 3, 2, 18000, "bahan"],
    ["Hakpen (jarum rajut) 3 mm", "", "buah", 4, 2, 12000, "alat"],
    ["Gunting benang", "", "buah", 2, 1, 15000, "alat"],
    ["Penanda tusukan", "Warna-warni", "set", 1, 1, 10000, "alat"],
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
  await query(`insert into shop_options (shop_id, kind, name) values ($1,'satuan','pak'), ($1,'kategori','gantungan tas')`, [rina]);

  // Riwayat keuangan setahun (fiktif) supaya grafik & filter bisa dicoba.
  const tx: [string, number, string, number, string][] = [
    ["masuk", 290000, "Bazar UMKM kampus", -18, "Bazar"],
    ["masuk", 435000, "Titip jual toko oleh-oleh", -25, "Titip jual"],
    ["keluar", 150000, "Kulakan milk cotton 10 gulung", -20, "Bahan & alat"],
    ["keluar", 38000, "Dakron 1 kg", -14, "Bahan & alat"],
    ["keluar", 25000, "Plastik kemasan & label", -9, "Kemasan"],
    ["keluar", 18000, "Ongkir bahan dari Solo", -5, "Ongkos kirim"],
    ["masuk", 60000, "DP Tote Bag — Bagus", -1, "Uang muka (DP)"],
  ];
  const seedRand = (n: number) => {
    const x = Math.sin(n * 9301 + 49297) * 233280;
    return x - Math.floor(x);
  };
  for (let m = 1; m <= 11; m++) {
    const base = -m * 30;
    tx.push(["masuk", 300000 + Math.round(seedRand(m) * 9) * 50000, "Penjualan bulanan (rekap)", base - 3, "Penjualan"]);
    tx.push(["masuk", 80000 + Math.round(seedRand(m + 50) * 6) * 20000, "Pesanan custom", base - 12, "Penjualan"]);
    tx.push(["keluar", 120000 + Math.round(seedRand(m + 99) * 5) * 30000, "Kulakan benang", base - 6, "Bahan & alat"]);
    tx.push(["keluar", 20000 + Math.round(seedRand(m + 7) * 4) * 5000, "Kemasan & label", base - 15, "Kemasan"]);
    if (m % 3 === 0) tx.push(["keluar", 150000, "Upah bantu merajut", base - 20, "Gaji & upah"]);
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
     ($1,$3,'Sari Wulandari','sari.' || $7::text,$4,'Perajut','081200000011',$5::text::jsonb),
     ($2,$3,'Dimas Pratama','dimas.' || $7::text,$4,'Admin pesanan','081200000012',$6::text::jsonb)`,
    [
      sari,
      dimas,
      rina,
      o.hash,
      JSON.stringify(["pesanan.lihat", "produk.lihat", "persediaan.lihat", "persediaan.pakai", "tugas.daftar"]),
      JSON.stringify(["pesanan.lihat", "pesanan.kelola", "pesanan.bayar", "produk.lihat", "produk.kelola", "persediaan.lihat", "persediaan.pakai", "persediaan.kulakan", "tugas.daftar", "tugas.atur", "website.ubah"]),
      o.suffix,
    ]
  );
  // oid: 0 Sinta beruang (dikerjakan), 1 Bagus tote (baru), 2 Notaris gurita x20 (baru), 3 Maya tulip (siap), 4 Rudi hat (selesai)
  const tasks: [string, string, number, number, string, string, number | null][] = [
    [oid[0], sari, 1, 3, "proses", "Pita merah di leher, jangan lupa label nama.", null],
    [oid[2], sari, 8, 10, "todo", "Warna tosca semua. Ring perak ada di lemari.", null],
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
