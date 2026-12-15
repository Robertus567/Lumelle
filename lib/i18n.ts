/** Dwibahasa sederhana: teks ditulis berpasangan t("Indonesia", "English"). */
export type Lang = "id" | "en";
export const LANG_COOKIE = "lumelle_lang";
export const asLang = (v: unknown): Lang => (v === "en" ? "en" : "id");
export type T = (id: string, en: string) => string;
export const makeT = (lang: Lang): T => (id, en) => (lang === "en" ? en : id);
/** pasangan teks untuk konstanta di luar komponen */
export type Pair = readonly [string, string];
export const pick = (lang: Lang, p: Pair) => (lang === "en" ? p[1] : p[0]);
