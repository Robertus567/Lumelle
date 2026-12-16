import "server-only";
import { cookies } from "next/headers";
import { LANG_COOKIE, asLang, makeT, type Lang } from "./i18n";

export async function getLang(): Promise<Lang> {
  try {
    return asLang((await cookies()).get(LANG_COOKIE)?.value);
  } catch {
    return "id";
  }
}
export async function getT() {
  return makeT(await getLang());
}

/** generateMetadata dwibahasa untuk halaman: export const generateMetadata = titled("Judul", "Title"). */
export function titled(id: string, en: string, desc?: [string, string]) {
  return async () => {
    const lang = await getLang();
    return { title: lang === "en" ? en : id, ...(desc ? { description: lang === "en" ? desc[1] : desc[0] } : {}) };
  };
}
