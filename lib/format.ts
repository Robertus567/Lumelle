export const rupiah = (n: number) =>
  "Rp" + Math.round(n || 0).toLocaleString("id-ID");

export const shortRupiah = (n: number, lang: "id" | "en" = "id") => {
  const v = Math.round(n || 0);
  const loc = lang === "en" ? "en-US" : "id-ID";
  if (Math.abs(v) >= 1_000_000) return `Rp${(v / 1_000_000).toLocaleString(loc, { maximumFractionDigits: 1 })}${lang === "en" ? "M" : " jt"}`;
  if (Math.abs(v) >= 1_000) return `Rp${(v / 1_000).toLocaleString(loc, { maximumFractionDigits: 1 })}${lang === "en" ? "K" : " rb"}`;
  return `Rp${v}`;
};

export const hours = (h: number, lang: "id" | "en" = "id") => {
  const v = Math.round((h || 0) * 10) / 10;
  return lang === "en" ? `${v.toLocaleString("en-US")} h` : `${v.toLocaleString("id-ID")} jam`;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const monthNames = (lang: "id" | "en" = "id") => (lang === "en" ? MONTHS_EN : MONTHS);
export const dayNames = (lang: "id" | "en" = "id") => (lang === "en" ? DAYS_EN : DAYS);

export function toDate(d: string | Date | null | undefined): Date | null {
  if (!d) return null;
  if (d instanceof Date) return d;
  const s = String(d).slice(0, 10);
  const [y, m, day] = s.split("-").map(Number);
  if (!y || !m || !day) return null;
  return new Date(y, m - 1, day);
}

export const tanggal = (d: string | Date | null | undefined, lang: "id" | "en" = "id") => {
  const x = toDate(d);
  if (!x) return "—";
  if (lang === "en") return `${DAYS_EN[x.getDay()]}, ${MONTHS_EN[x.getMonth()]} ${x.getDate()}`;
  return `${DAYS[x.getDay()]}, ${x.getDate()} ${MONTHS[x.getMonth()]}`;
};

export const tanggalPanjang = (d: string | Date | null | undefined, lang: "id" | "en" = "id") => {
  const x = toDate(d);
  if (!x) return "—";
  if (lang === "en") return `${MONTHS_EN[x.getMonth()]} ${x.getDate()}, ${x.getFullYear()}`;
  return `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
};

export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

export const waLink = (phone: string, text: string) => {
  let p = (phone || "").replace(/[^0-9]/g, "");
  if (p.startsWith("0")) p = "62" + p.slice(1);
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
};
