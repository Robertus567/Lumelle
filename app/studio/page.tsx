import Link from "next/link";
import { ArrowRight, CalendarClock, AlertTriangle, PackageOpen, Wallet, ClipboardList, Check } from "lucide-react";
import { requireShop } from "@/lib/auth";
import { getDashboard, getOrders, getMaterials, getProducts } from "@/lib/data";
import { schedule, weeklyCapacity } from "@/lib/capacity";
import { rupiah, shortRupiah, tanggal, hours } from "@/lib/format";
import { PageHeader, Stat, Badge } from "@/components/ui";
import { WeeklyAdvice } from "@/components/studio/pages/WeeklyAdvice";

export const metadata = { title: "Ringkasan" };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("id-ID", { hour: "numeric", hour12: false, timeZone: "Asia/Jakarta" }).format(new Date()));
  return h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 19 ? "Selamat sore" : "Selamat malam";
}

export default async function Ringkasan() {
  const shop = await requireShop();
  const [d, orders, materials, products] = await Promise.all([getDashboard(shop.id), getOrders(shop.id), getMaterials(shop.id), getProducts(shop.id)]);
  const sched = schedule(orders, shop.hours_per_day, shop.days_per_week);
  const weekCap = weeklyCapacity(shop.hours_per_day, shop.days_per_week);
  const loadPct = Math.round((d.activeHours / Math.max(1, weekCap)) * 100);
  const low = materials.filter((m) => Number(m.qty) <= Number(m.min_qty));
  const net = d.income30 - d.expense30;

  const steps = [
    { done: !!shop.whatsapp && !!shop.city, label: "Lengkapi kota & nomor WhatsApp", href: "/studio/pengaturan" },
    { done: products.length > 0, label: "Tambahkan produk pertama", href: "/studio/produk" },
    { done: products.some((p) => p.hpp > 0), label: "Hitung harga adil satu produk", href: "/studio/harga" },
    { done: shop.published, label: "Terbitkan website toko", href: "/studio/website" },
  ];
  const remaining = steps.filter((s) => !s.done);

  return (
    <div className="rise">
      <PageHeader eyebrow={greeting()} title={shop.name} desc="Ini yang terjadi di tokomu. Urutan pesanan di bawah sudah disusun berdasarkan tenggat." />

      {remaining.length > 0 && (
        <section className="card mb-8 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[1.2rem] font-semibold">Langkah awal studio</h2>
            <Badge tone="coral">{steps.length - remaining.length} dari {steps.length} selesai</Badge>
          </div>
          <ul className="mt-4 grid gap-2 @2xl:grid-cols-2">
            {steps.map((s) => (
              <li key={s.label}>
                <Link href={s.href} className="group flex min-h-[52px] items-center gap-3 rounded-2xl border border-line px-4 transition-colors hover:border-ink">
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${s.done ? "bg-ok text-white" : "border-2 border-dashed border-line-2"}`}>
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
        <Stat label="Pesanan aktif" value={d.active} hint={d.newOrders ? `${d.newOrders} baru menunggu dicek` : "Tidak ada yang baru"} icon={<ClipboardList size={20} />} tone="coral" />
        <Stat label="Antrian kerja" value={`${(d.activeHours / Math.max(1, weekCap)).toLocaleString("id-ID", { maximumFractionDigits: 1 })} mgg`} hint={`${hours(d.activeHours)} · kapasitas ${hours(weekCap)}/minggu`} icon={<CalendarClock size={20} />} tone={loadPct > 100 ? "warn" : "sea"} />
        <Stat label="Bersih 30 hari" value={shortRupiah(net)} hint={`Masuk ${shortRupiah(d.income30)} · Keluar ${shortRupiah(d.expense30)}`} icon={<Wallet size={20} />} />
        <Stat label="Benang menipis" value={d.lowStock} hint={d.lowStock ? "Perlu kulakan" : "Stok aman"} icon={<PackageOpen size={20} />} tone={d.lowStock ? "warn" : "plain"} />
      </div>

      <div className="mt-8 grid gap-6 @4xl:grid-cols-[1.4fr_1fr]">
        <section className="card p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-[1.2rem] font-semibold">Antrian kerja</h2>
            <Link href="/studio/pesanan" className="link-stitch font-semibold text-coral">Buka papan</Link>
          </div>
          {sched.length === 0 ? (
            <p className="text-ink-2">Belum ada pesanan aktif. Bagikan link website tokomu supaya pembeli bisa memesan.</p>
          ) : (
            <ol className="grid gap-3">
              {sched.slice(0, 5).map((o, i) => {
                const full = orders.find((x) => x.id === o.id)!;
                return (
                  <li key={o.id} className="flex items-center gap-4 rounded-2xl bg-paper-2/60 px-4 py-3.5">
                    <span className="font-display text-[1.35rem] font-semibold text-ink-3 tabular">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{full.title}</p>
                      <p className="text-[0.9375rem] text-ink-2">{full.customer_name} · {full.quantity} pcs · {hours(full.est_hours)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[0.9375rem] text-ink-2">Selesai {tanggal(o.finish)}</p>
                      {o.late ? <Badge tone="bad"><AlertTriangle size={14} />Lewat tenggat {tanggal(full.due_date)}</Badge> : full.due_date ? <Badge tone="ok">Aman · tenggat {tanggal(full.due_date)}</Badge> : <Badge>Tanpa tenggat</Badge>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <div className="grid content-start gap-6">
          <WeeklyAdvice />
          <section className="card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[1.2rem] font-semibold">Gudang benang</h2>
              <Link href="/studio/gudang" className="link-stitch font-semibold text-coral">Kelola</Link>
            </div>
            {low.length === 0 ? (
              <p className="text-ink-2">Semua bahan di atas batas aman.</p>
            ) : (
              <ul className="grid gap-2.5">
                {low.slice(0, 4).map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3">
                    <span className="font-medium">{m.name} <span className="text-ink-2">{m.color}</span></span>
                    <Badge tone="warn">sisa {Number(m.qty)} {m.unit}</Badge>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-[0.9375rem] text-ink-3">Nilai stok: {rupiah(materials.reduce((s, m) => s + Number(m.qty) * m.price_per_unit, 0))}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
