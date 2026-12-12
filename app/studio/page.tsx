import Link from "next/link";
import { ArrowRight, CalendarClock, AlertTriangle, PackageOpen, Wallet, ClipboardList, Check, Lock, ListChecks, Phone } from "lucide-react";
import { requireActor, accessOf } from "@/lib/auth";
import { can } from "@/lib/perms";
import { getDashboard, getOrders, getMaterials, getProducts, getTasks } from "@/lib/data";
import { schedule, weeklyCapacity } from "@/lib/capacity";
import { shortRupiah, tanggal, hours } from "@/lib/format";
import { PageHeader, Stat, Badge } from "@/components/ui";
import { WeeklyAdvice } from "@/components/studio/pages/WeeklyAdvice";

export const metadata = { title: "Ringkasan" };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("id-ID", { hour: "numeric", hour12: false, timeZone: "Asia/Jakarta" }).format(new Date()));
  return h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 19 ? "Selamat sore" : "Selamat malam";
}

export default async function Ringkasan({ searchParams }: { searchParams: Promise<{ akses?: string }> }) {
  const actor = await requireActor();
  const shop = actor.shop;
  const acc = accessOf(actor);
  const sp = await searchParams;
  const owner = actor.role === "owner";
  const seeOrders = can(acc, "pesanan.lihat");
  const seeMoney = can(acc, "keuangan.lihat");
  const seeStock = can(acc, "persediaan.lihat");
  const seeTasks = can(acc, "tugas.daftar") || can(acc, "tugas.atur");

  const [d, orders, materials, products, myTasks] = await Promise.all([
    getDashboard(shop.id),
    seeOrders ? getOrders(shop.id) : Promise.resolve([]),
    seeStock ? getMaterials(shop.id) : Promise.resolve([]),
    owner ? getProducts(shop.id) : Promise.resolve([]),
    seeTasks ? getTasks(shop.id, actor.assigneeId) : Promise.resolve([]),
  ]);
  const sched = schedule(orders, shop.hours_per_day, shop.days_per_week);
  const weekCap = weeklyCapacity(shop.hours_per_day, shop.days_per_week);
  const loadPct = Math.round((d.activeHours / Math.max(1, weekCap)) * 100);
  const low = materials.filter((m) => Number(m.qty) <= Number(m.min_qty));
  const net = d.income30 - d.expense30;
  const openTasks = myTasks.filter((t) => t.status !== "selesai");

  const steps = [
    { done: !!shop.whatsapp && !!shop.city, label: "Lengkapi kota & nomor WhatsApp", href: "/studio/pengaturan" },
    { done: products.length > 0, label: "Tambahkan produk pertama", href: "/studio/produk" },
    { done: products.some((p) => p.hpp > 0), label: "Hitung harga adil satu produk", href: "/studio/harga" },
    { done: shop.published, label: "Terbitkan website toko", href: "/studio/website" },
  ];
  const remaining = steps.filter((s) => !s.done);
  const firstName = actor.name.split(" ")[0];

  return (
    <div className="rise">
      <PageHeader
        eyebrow={greeting()}
        title={owner ? shop.name : `Halo, ${firstName}`}
        desc={owner ? "Ini keadaan tokomu hari ini. Pesanan sudah diurutkan dari tenggat paling dekat." : `Kamu masuk sebagai tim ${shop.name}. Menu yang terlihat sesuai akses yang diberikan pemilik toko.`}
      />

      {sp.akses === "ditolak" && (
        <div role="alert" className="mb-6 flex items-start gap-3 rounded-[18px] border border-warn/30 bg-warn-soft px-4 py-3.5 text-[0.95rem]">
          <Lock size={18} className="mt-0.5 shrink-0 text-warn" />
          <p>
            <b>Halaman tadi terkunci untukmu.</b> Minta pemilik toko membuka aksesnya di menu Kelola Pengguna.
          </p>
        </div>
      )}

      {owner && remaining.length > 0 && (
        <section className="card ring-grad mb-7 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[1.15rem] font-semibold">Langkah awal tokomu</h2>
            <Badge tone="berry">
              {steps.length - remaining.length} dari {steps.length} selesai
            </Badge>
          </div>
          <ul className="mt-4 grid gap-2 @2xl:grid-cols-2">
            {steps.map((s) => (
              <li key={s.label}>
                <Link href={s.href} className="group flex min-h-[52px] items-center gap-3 rounded-[16px] border border-line px-4 transition-colors hover:border-berry/40 hover:bg-berry-soft/30">
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${s.done ? "bg-teal text-white" : "border-2 border-dashed border-line-2"}`}>
                    {s.done && <Check size={16} strokeWidth={3} />}
                  </span>
                  <span className={`font-medium ${s.done ? "text-ink-3 line-through" : ""}`}>{s.label}</span>
                  {!s.done && <ArrowRight size={18} className="ml-auto text-ink-3 transition-transform group-hover:translate-x-1" />}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-4 @lg:grid-cols-2 @4xl:grid-cols-4">
        {seeOrders && <Stat label="Pesanan aktif" value={d.active} hint={d.newOrders ? `${d.newOrders} baru menunggu dicek` : "Tidak ada yang baru"} icon={<ClipboardList size={20} />} tone="berry" />}
        {seeOrders && (
          <Stat
            label="Antrian kerja"
            value={`${(d.activeHours / Math.max(1, weekCap)).toLocaleString("id-ID", { maximumFractionDigits: 1 })} minggu`}
            hint={`${hours(d.activeHours)} kerja · kapasitas ${hours(weekCap)}/minggu`}
            icon={<CalendarClock size={20} />}
            tone={loadPct > 100 ? "warn" : "teal"}
          />
        )}
        {seeMoney && <Stat label="Sisa bersih 30 hari" value={(net < 0 ? "−" : "") + shortRupiah(Math.abs(net))} hint={`Masuk ${shortRupiah(d.income30)} · Keluar ${shortRupiah(d.expense30)}`} icon={<Wallet size={20} />} tone="iris" />}
        {seeStock && <Stat label="Persediaan menipis" value={d.lowStock} hint={d.lowStock ? "Perlu beli lagi" : "Stok aman"} icon={<PackageOpen size={20} />} tone={d.lowStock ? "warn" : "marigold"} />}
        {seeTasks && <Stat label="Tugasku belum selesai" value={openTasks.length} hint={openTasks.length ? "Lihat di Tim & Tugas" : "Semua beres"} icon={<ListChecks size={20} />} tone="sky" />}
      </div>

      <div className="mt-7 grid gap-6 @4xl:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-6">
          {seeTasks && openTasks.length > 0 && (
            <section className="card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-[1.15rem] font-semibold">Tugasku</h2>
                <Link href="/studio/tugas" className="btn btn-soft btn-sm">
                  Buka semua <ArrowRight size={15} />
                </Link>
              </div>
              <ul className="grid gap-2.5">
                {openTasks.slice(0, 4).map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[16px] bg-sky-soft/50 px-4 py-3">
                    <div className="min-w-0 flex-[1_1_14rem]">
                      <p className="truncate font-semibold">
                        {t.order_title} <span className="font-normal text-ink-2">· {t.quantity} pcs</span>
                      </p>
                      <p className="flex flex-wrap items-center gap-x-1.5 text-[0.88rem] text-ink-2">
                        {t.customer_name}
                        {t.customer_contact && (
                          <>
                            <Phone size={13} /> {t.customer_contact}
                          </>
                        )}
                      </p>
                    </div>
                    <Badge tone={t.status === "proses" ? "iris" : "plain"}>{t.status === "proses" ? "Sedang dikerjakan" : "Belum mulai"}</Badge>
                    {(t.due_date || t.order_due) && <Badge tone="marigold">Tenggat {tanggal(t.due_date || t.order_due)}</Badge>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {seeOrders && (
            <section className="card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-[1.15rem] font-semibold">Urutan pengerjaan</h2>
                <Link href="/studio/pesanan" className="btn btn-soft btn-sm">
                  Semua pesanan <ArrowRight size={15} />
                </Link>
              </div>
              {sched.length === 0 ? (
                <p className="text-ink-2">Belum ada pesanan aktif. Bagikan link website tokomu supaya pembeli bisa memesan.</p>
              ) : (
                <ol className="@container grid gap-2.5">
                  {sched.slice(0, 5).map((o, i) => {
                    const full = orders.find((x) => x.id === o.id)!;
                    return (
                      <li key={o.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-[16px] bg-paper-2/70 px-4 py-3 @lg:grid-cols-[auto_minmax(0,1fr)_auto] @lg:gap-x-4">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-grad text-[0.9rem] font-bold text-white tabular">{i + 1}</span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{full.title}</p>
                          <p className="text-[0.9rem] text-ink-2">
                            {full.customer_name} · {full.quantity} pcs · {hours(full.est_hours)}
                          </p>
                        </div>
                        <div className="col-start-2 text-left @lg:col-start-auto @lg:text-right">
                          <p className="text-[0.88rem] text-ink-2">Perkiraan selesai {tanggal(o.finish)}</p>
                          {o.late ? (
                            <Badge tone="bad">
                              <AlertTriangle size={14} />
                              Lewat tenggat {tanggal(full.due_date)}
                            </Badge>
                          ) : full.due_date ? (
                            <Badge tone="ok">Aman · tenggat {tanggal(full.due_date)}</Badge>
                          ) : (
                            <Badge>Tanpa tenggat</Badge>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          )}
        </div>

        <div className="grid content-start gap-6">
          {owner && <WeeklyAdvice />}
          {seeStock && (
            <section className="card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-[1.15rem] font-semibold">Persediaan menipis</h2>
                <Link href="/studio/persediaan" className="btn btn-soft btn-sm">
                  Buka <ArrowRight size={15} />
                </Link>
              </div>
              {low.length === 0 ? (
                <p className="text-ink-2">Semua bahan & alat di atas batas aman.</p>
              ) : (
                <ul className="grid gap-2.5">
                  {low.slice(0, 5).map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3">
                      <span className="font-medium">
                        {m.name} <span className="text-ink-2">{m.color}</span>
                      </span>
                      <Badge tone="warn">
                        sisa {Number(m.qty)} {m.unit}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {!seeOrders && !seeStock && !seeTasks && !owner && (
            <section className="card p-6 text-ink-2">Belum ada fitur yang dibuka untukmu. Hubungi pemilik toko supaya aksesmu diatur.</section>
          )}
        </div>
      </div>
    </div>
  );
}
