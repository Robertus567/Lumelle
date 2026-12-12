/** Penjaga Kapasitas & pembagian Pesanan Keroyokan. Murni kode, tanpa AI. */
import { isoDate, toDate } from "./format";

export function isWorkday(d: Date, daysPerWeek: number) {
  const day = d.getDay(); // 0 = Minggu
  if (daysPerWeek >= 7) return true;
  if (daysPerWeek === 6) return day !== 0;
  return day !== 0 && day !== 6 && (daysPerWeek >= 5 || day <= daysPerWeek);
}

/** Jumlah hari kerja dari besok s.d. tanggal `until` (inklusif). */
export function workdaysUntil(until: Date, daysPerWeek: number, from = new Date()) {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let n = 0;
  for (let i = 0; i < 400; i++) {
    d.setDate(d.getDate() + 1);
    if (d > until) break;
    if (isWorkday(d, daysPerWeek)) n++;
  }
  return n;
}

/** Tanggal selesai jika `totalHours` dikerjakan mulai besok. */
export function finishDate(totalHours: number, hoursPerDay: number, daysPerWeek: number, from = new Date()) {
  const perDay = Math.max(0.5, hoursPerDay);
  let left = Math.max(0, totalHours);
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let i = 0; i < 730 && left > 0; i++) {
    d.setDate(d.getDate() + 1);
    if (isWorkday(d, daysPerWeek)) left -= perDay;
  }
  return d;
}

export type LoadOrder = { id: string; est_hours: number; due_date: string | null; status: string };

export type ScheduledOrder = LoadOrder & { finish: string; late: boolean };

/** Urutkan pesanan aktif berdasarkan tenggat, lalu hitung kapan masing-masing selesai. */
export function schedule(orders: LoadOrder[], hoursPerDay: number, daysPerWeek: number): ScheduledOrder[] {
  const active = orders
    .filter((o) => o.status === "baru" || o.status === "dikerjakan")
    .sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999"));
  let cum = 0;
  return active.map((o) => {
    cum += o.est_hours;
    const fin = finishDate(cum, hoursPerDay, daysPerWeek);
    const due = toDate(o.due_date);
    return { ...o, finish: isoDate(fin), late: !!due && fin > due };
  });
}

export function weeklyCapacity(hoursPerDay: number, daysPerWeek: number) {
  return Math.round(hoursPerDay * daysPerWeek * 10) / 10;
}

export type Member = { shop_id: string; name: string; hours_per_day: number; days_per_week: number; load: number };

export type Allocation = { shop_id: string; name: string; quantity: number; capacityUnits: number };

/**
 * Bagi pesanan besar ke anggota kolektif sesuai sisa kapasitas sampai tenggat.
 * Metode largest remainder supaya total tepat sama dengan jumlah pesanan.
 */
export function allocate(quantity: number, hoursPerUnit: number, due: Date, members: Member[]) {
  const caps = members.map((m) => {
    const free = workdaysUntil(due, m.days_per_week) * m.hours_per_day - m.load;
    return { ...m, capacityUnits: Math.max(0, Math.floor(free / Math.max(0.1, hoursPerUnit))) };
  });
  const totalCap = caps.reduce((s, c) => s + c.capacityUnits, 0);
  const target = Math.min(quantity, totalCap);
  if (totalCap === 0) {
    return { allocations: caps.map((c) => ({ shop_id: c.shop_id, name: c.name, quantity: 0, capacityUnits: 0 })), shortfall: quantity };
  }
  const raw = caps.map((c) => (c.capacityUnits / totalCap) * target);
  const base = raw.map((r, i) => Math.min(Math.floor(r), caps[i].capacityUnits));
  let rest = target - base.reduce((s, b) => s + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac);
  for (const { i } of order) {
    if (rest <= 0) break;
    if (base[i] < caps[i].capacityUnits) {
      base[i]++;
      rest--;
    }
  }
  const allocations: Allocation[] = caps.map((c, i) => ({
    shop_id: c.shop_id,
    name: c.name,
    quantity: base[i],
    capacityUnits: c.capacityUnits,
  }));
  return { allocations, shortfall: quantity - target };
}
