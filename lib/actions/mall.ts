"use server";
import { getActor } from "../auth";
import { getDirectory } from "../data";
import { one } from "../db";
import type { MallShop } from "../types";

/** Toko milikmu di tengah mal, diapit toko-toko lain yang sudah terbit. */
export async function getMyMall(): Promise<{ shops: MallShop[]; index: number } | null> {
  const a = await getActor();
  if (!a) return null;
  const s = a.shop;
  const stats = await one<{ products: number; categories: string | null }>(
    `select count(*)::int as products, string_agg(distinct category, ', ') as categories from products where shop_id=$1 and visible`,
    [s.id]
  );
  const mine: MallShop = {
    name: s.name,
    slug: s.slug,
    tagline: s.tagline,
    city: s.city,
    theme: s.theme,
    published: s.published,
    products: stats?.products ?? 0,
    categories: stats?.categories ?? null,
    own: true,
  };
  const others = (await getDirectory("")).filter((d) => d.slug !== s.slug).slice(0, 8).map((d) => ({ ...d, published: true }));
  const left = Math.min(2, Math.floor(others.length / 2));
  return { shops: [...others.slice(0, left), mine, ...others.slice(left)], index: left };
}
