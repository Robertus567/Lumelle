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

/** Data demo fiktif supaya juri bisa langsung mencoba. Semua nama & toko rekaan. */
export async function seedDemo(query: Query) {
  const exists = await query("select 1 from users where email = 'demo@lumelle.id'");
  if (exists.length) return;

  const hash = bcrypt.hashSync("lumelle123", 10);
  const mk = async (email: string, name: string, shop: Record<string, unknown>) => {
    const uid = id();
    const sid = id();
    await query("insert into users (id, email, name, password_hash) values ($1,$2,$3,$4)", [uid, email, name, hash]);
    await query(
      `insert into shops (id, user_id, name, slug, tagline, city, whatsapp, instagram, hours_per_day, days_per_week, hourly_wage, published, theme, site)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb)`,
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
    return sid;
  };

  const rinaSite = [
    makeBlock("hero", {
      eyebrow: "Rumah rajut kecil di Tembalang",
      title: "Rajutan tangan yang dibuat pelan-pelan, untuk dipeluk lama.",
      subtitle: "Boneka, tas, dan aksesori crochet bertema laut. Semua dirajut sendiri, bisa custom warna dan ukuran.",
      cta: "Lihat karya",
    }),
    makeBlock("about", {
      title: "Dari sela waktu menidurkan anak",
      body: "Kait & Kasih lahir tahun 2019 dari hobi merajut di sela mengurus rumah. Sekarang kami merajut bersama dua tetangga, memakai benang milk cotton yang lembut dan aman untuk anak-anak.",
      since: "2019",
    }),
    makeBlock("catalog"),
    makeBlock("process"),
    makeBlock("testimonials"),
    makeBlock("faq"),
    makeBlock("order"),
    makeBlock("contact"),
  ];

  const rina = await mk("demo@lumelle.id", "Rina Kartika", {
    name: "Kait & Kasih",
    slug: "kait-dan-kasih",
    tagline: "Crochet bertema laut, dirajut tangan di Semarang",
    city: "Semarang",
    whatsapp: "081200000000",
    instagram: "kaitdankasih.demo",
    hours_per_day: 5,
    days_per_week: 6,
    hourly_wage: 12000,
    published: true,
    theme: "hangat",
    site: rinaSite,
  });
  const tuti = await mk("tuti@lumelle.id", "Tuti Rahayu", {
    name: "Rajutan Bu Tuti",
    slug: "rajutan-bu-tuti",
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
    name: "Benang Ani",
    slug: "benang-ani",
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
  for (const [sid, list] of [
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

  const orders: [string, string, string, string, number, number, number, number | null, string, string, boolean][] = [
    ["Sinta", "0812xxxx (WA)", "Boneka Beruang Madu warna krem", "Untuk kado ulang tahun anak, tambahkan pita merah di leher.", 1, 145000, 8, 3, "dikerjakan", "web", true],
    ["Bagus", "@bagus.ig", "Tote Bag Ombak navy", "Minta lapisan dalam warna kuning.", 1, 185000, 12, 9, "baru", "chat", false],
    ["Kantor Notaris Wulan", "0813xxxx (WA)", "Gantungan Kunci Gurita", "Suvenir ulang tahun kantor, warna tosca semua.", 20, 460000, 24, 12, "baru", "manual", false],
    ["Maya", "0857xxxx (WA)", "Buket Tulip Rajut", "Untuk wisuda, 5 tangkai merah muda.", 1, 95000, 5, 1, "siap", "web", true],
    ["Rudi", "0821xxxx (WA)", "Bucket Hat Nelayan", "Lingkar kepala 58 cm, warna mint.", 1, 120000, 7, -6, "selesai", "web", true],
    ["Lia", "0819xxxx (WA)", "Tatakan Gelas Kerang", "2 set, warna salem.", 2, 80000, 4, -12, "selesai", "manual", true],
  ];
  for (const o of orders) {
    await query(
      `insert into orders (id, shop_id, customer_name, customer_contact, title, details, quantity, price_total, est_hours, due_date, status, source, paid, created_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13, now() - interval '3 days')`,
      [id(), rina, o[0], o[1], o[2], o[3], o[4], o[5], o[6], o[7] === null ? null : day(o[7]), o[8], o[9], o[10]]
    );
  }

  const materials: [string, string, string, number, number, number][] = [
    ["Milk cotton", "Biru laut", "gulung", 6, 3, 15000],
    ["Milk cotton", "Krem", "gulung", 2, 3, 15000],
    ["Milk cotton", "Tosca", "gulung", 9, 4, 15000],
    ["Dakron isian", "Putih", "kg", 0.6, 0.5, 38000],
    ["Mata boneka 10 mm", "Hitam", "pasang", 30, 10, 1000],
    ["Ring gantungan kunci", "Perak", "pcs", 8, 20, 700],
  ];
  for (const m of materials) {
    await query(
      `insert into materials (id, shop_id, name, color, unit, qty, min_qty, price_per_unit) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [id(), rina, ...m]
    );
  }

  const tx: [string, number, string, number][] = [
    ["masuk", 120000, "Bucket Hat — Rudi", -6],
    ["masuk", 80000, "Tatakan Gelas — Lia", -12],
    ["masuk", 290000, "Bazar UMKM kampus", -18],
    ["masuk", 435000, "Titip jual toko oleh-oleh", -25],
    ["keluar", 150000, "Kulakan milk cotton 10 gulung", -20],
    ["keluar", 38000, "Dakron 1 kg", -14],
    ["keluar", 25000, "Plastik kemasan & label", -9],
    ["masuk", 145000, "DP Boneka Beruang — Sinta", -3],
    ["masuk", 95000, "Buket Tulip — Maya", -2],
  ];
  for (const t of tx) {
    await query(`insert into transactions (id, shop_id, kind, amount, note, tx_date) values ($1,$2,$3,$4,$5,$6)`, [
      id(),
      rina,
      t[0],
      t[1],
      t[2],
      day(t[3]),
    ]);
  }

  const col = id();
  await query(`insert into collectives (id, name, code, owner_shop_id) values ($1,$2,$3,$4)`, [
    col,
    "Kolektif Rajut Tembalang",
    "RAJUT-7Q2",
    rina,
  ]);
  for (const s of [rina, tuti, ani]) {
    await query(`insert into collective_members (collective_id, shop_id) values ($1,$2)`, [col, s]);
  }
  const go = id();
  await query(
    `insert into group_orders (id, collective_id, coordinator_shop_id, title, client_name, quantity, unit_price, hours_per_unit, due_date)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [go, col, rina, "Gantungan Kunci Ikan untuk suvenir seminar", "Panitia Seminar Bahari (fiktif)", 60, 22000, 1, day(20)]
  );
  for (const [s, qn, st] of [
    [rina, 18, "dikerjakan"],
    [tuti, 24, "diserahkan"],
    [ani, 18, "dikerjakan"],
  ] as const) {
    const aid = id();
    await query(`insert into group_allocations (id, group_order_id, shop_id, quantity, status) values ($1,$2,$3,$4,$5)`, [
      aid,
      go,
      s,
      qn,
      st,
    ]);
    await query(
      `insert into orders (id, shop_id, customer_name, title, details, quantity, price_total, est_hours, due_date, status, source, allocation_id)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'kolektif',$11)`,
      [
        id(),
        s,
        "Kolektif Rajut Tembalang",
        "Gantungan Kunci Ikan (bagian kolektif)",
        "Bagian dari pesanan keroyokan. Serahkan ke koordinator: Kait & Kasih.",
        qn,
        qn * 22000,
        qn * 1,
        day(18),
        st === "diserahkan" ? "selesai" : "dikerjakan",
        aid,
      ]
    );
  }
  void pid;
}
