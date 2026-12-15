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
