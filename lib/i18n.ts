/** Dwibahasa sederhana: teks ditulis berpasangan t("Indonesia", "English"). */
export type Lang = "id" | "en";
export const LANG_COOKIE = "lumelle_lang";
export const asLang = (v: unknown): Lang => (v === "en" ? "en" : "id");
/** pasangan teks untuk konstanta di luar komponen */
export type Pair = readonly [string, string];
export const pick = (lang: Lang, p: Pair) => (lang === "en" ? p[1] : p[0]);
export type T = ((id: string, en: string) => string) & { lang: Lang; p: (x: Pair) => string };
export const makeT = (lang: Lang): T => Object.assign((id: string, en: string) => (lang === "en" ? en : id), { lang, p: (x: Pair) => pick(lang, x) });
/** Bahasa untuk tulisan di tekstur 3D (dibaca dari <html lang>, tekstur dibuat ulang saat halaman dimuat ulang). */
export const texLang = (): Lang => (typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "id");
