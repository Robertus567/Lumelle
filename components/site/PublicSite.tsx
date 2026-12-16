import { getLang } from "@/lib/i18n-server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicProducts, getPublicShop } from "@/lib/data";
import { sanitizeDoc, siteMap } from "@/lib/blocks";
import { SiteRenderer } from "./SiteRenderer";

/** Data bersama untuk semua halaman publik toko. */
async function load(slug: string) {
  const shop = await getPublicShop(slug);
  if (!shop) return null;
  const doc = sanitizeDoc(shop.site);
  return { shop, doc, map: siteMap(doc) };
}

export async function siteMetadata(slug: string, path: string | null): Promise<Metadata> {
  const d = await load(slug);
  const en = (await getLang()) === "en";
  if (!d) return { title: en ? "Shop not found" : "Toko tidak ditemukan" };
  const { shop, doc } = d;
  const base = `${shop.name}${shop.city ? ` — ${shop.city}` : ""}`;
  if (path === null) return { title: { absolute: en ? `All products — ${shop.name}` : `Semua produk — ${shop.name}` }, description: en ? `The full catalogue of handmade works by ${shop.name}.` : `Katalog lengkap karya handmade ${shop.name}.` };
  const page = doc.pages.find((p) => p.path === path);
  if (!page) return { title: en ? "Page not found" : "Halaman tidak ditemukan" };
  const desc = page.desc || shop.tagline || (en ? `Handmade works by ${shop.name}${shop.city ? `, ${shop.city}` : ""}.` : `Karya handmade buatan tangan dari ${shop.name}${shop.city ? `, ${shop.city}` : ""}.`);
  return {
    title: { absolute: path ? `${page.name} — ${shop.name}` : base },
    description: desc,
    openGraph: { title: path ? `${page.name} — ${shop.name}` : shop.name, description: desc, type: "website" },
  };
}

/** path: "" beranda, "nama-halaman", atau null untuk halaman Semua produk. */
export async function PublicSite({ slug, path }: { slug: string; path: string | null }) {
  const d = await load(slug);
  if (!d) notFound();
  const { shop, doc, map } = d;
  const page = path === null ? null : doc.pages.find((p) => p.path === path);
  if (path !== null && !page) notFound();
  const products = (await getPublicProducts(shop.id)).map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    description: p.description,
    price: p.price,
    stock: p.stock,
    made_to_order: p.made_to_order,
    image_id: p.image_id,
  }));
  const catalog = doc.pages.flatMap((p) => p.blocks).find((b) => b.type === "catalog");
  return (
    <SiteRenderer
      lang={await getLang()}
      shop={shop}
      blocks={[doc.nav, ...(page ? page.blocks : catalog ? [catalog] : [])]}
      products={products}
      map={map}
      pagePath={page ? page.path : null}
    />
  );
}
