/** Rentang tanggal untuk filter Keuangan. Semua dihitung per tanggal kalender (WIB), bukan "30 hari" kira-kira. */

export type RangeKey = "3h" | "7h" | "bulanini" | "1b" | "1t" | "kustom";

export const RANGE_LABELS: Record<RangeKey, string> = {
  "3h": "3 hari terakhir",
  "7h": "1 minggu",
  bulanini: "Bulan ini",
  "1b": "1 bulan",
  "1t": "1 tahun",
  kustom: "Pilih tanggal",
};
export const RANGE_LABELS_EN: Record<RangeKey, string> = {
  "3h": "Last 3 days",
  "7h": "1 week",
  bulanini: "This month",
  "1b": "1 month",
  "1t": "1 year",
  kustom: "Pick dates",
};

const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (y: number, m: number, d: number) => {
  const x = new Date(Date.UTC(y, m, d));
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`;
};
const parts = (s: string) => s.split("-").map(Number) as [number, number, number];
export const validIso = (s?: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));

/** Tanggal hari ini di zona Asia/Jakarta, format YYYY-MM-DD. */
export function todayWIB(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export const daysInMonth = (y: number, m0: number) => new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate();

/** Mundur n bulan kalender; tanggal dijepit ke akhir bulan (31 Mar → 28/29 Feb). */
function minusMonths(s: string, n: number) {
  const [y, m, d] = parts(s);
  const tm = m - 1 - n;
  const ty = y + Math.floor(tm / 12);
  const tm0 = ((tm % 12) + 12) % 12;
  return iso(ty, tm0, Math.min(d, daysInMonth(ty, tm0)));
}
export const addDays = (s: string, n: number) => {
  const [y, m, d] = parts(s);
  return iso(y, m - 1, d + n);
};
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86_400_000) + 1;

export function resolveRange(key: string | undefined, from?: string, to?: string, today = todayWIB()) {
  const k = (Object.keys(RANGE_LABELS) as RangeKey[]).includes(key as RangeKey) ? (key as RangeKey) : "bulanini";
  let f = today;
  let t = today;
  switch (k) {
    case "3h":
      f = addDays(today, -2);
      break;
    case "7h":
      f = addDays(today, -6);
      break;
    case "bulanini":
      f = today.slice(0, 8) + "01";
      break;
    case "1b":
      f = addDays(minusMonths(today, 1), 1);
      break;
    case "1t":
      f = addDays(minusMonths(today, 12), 1);
      break;
    case "kustom":
      if (validIso(from)) f = from;
      if (validIso(to)) t = to;
      if (f > t) [f, t] = [t, f];
      if (daysBetween(f, t) > 3660) f = addDays(t, -3659);
      break;
  }
  return { key: k, from: f, to: t, days: daysBetween(f, t), today };
}

/** Bagi rentang jadi kelompok untuk grafik: harian (≤ 62 hari) atau bulanan. */
export function buckets(from: string, to: string, lang: "id" | "en" = "id") {
  const days = daysBetween(from, to);
  const out: { key: string; from: string; to: string; label: string; long: string }[] = [];
  const M = lang === "en" ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] : ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  if (days <= 62) {
    for (let i = 0; i < days; i++) {
      const d = addDays(from, i);
      const [y, m, dd] = parts(d);
      out.push({ key: d, from: d, to: d, label: `${dd}`, long: `${dd} ${M[m - 1]} ${y}` });
    }
    return { unit: "hari" as const, list: out };
  }
  let [y, m] = parts(from);
  const [ty, tm] = parts(to);
  while (y < ty || (y === ty && m <= tm)) {
    const start = iso(y, m - 1, 1);
    const end = iso(y, m - 1, daysInMonth(y, m - 1));
    out.push({ key: start.slice(0, 7), from: start < from ? from : start, to: end > to ? to : end, label: M[m - 1], long: `${M[m - 1]} ${y}` });
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return { unit: "bulan" as const, list: out };
}
