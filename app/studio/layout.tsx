import { getT } from "@/lib/i18n-server";
import { cookies } from "next/headers";
import { requireActor, accessOf } from "@/lib/auth";
import { one } from "@/lib/db";
import { can } from "@/lib/perms";
import { StudioShell, type Badges } from "@/components/studio/StudioShell";

export const dynamic = "force-dynamic";

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireActor();
  const shop = actor.shop;
  const acc = accessOf(actor);
  const jar = await cookies();
  const v = jar.get("lumelle_view")?.value;
  const c = await one<{ fresh: number; active: number; low: number; mine: number; title: string | null; owner_email: string | null }>(
    `select
      (select count(*) from orders where shop_id=$1 and status='baru')::int as fresh,
      (select count(*) from orders where shop_id=$1 and status in ('baru','dikerjakan'))::int as active,
      (select count(*) from materials where shop_id=$1 and qty <= min_qty)::int as low,
      (select count(*) from tasks where shop_id=$1 and assignee_id=$2 and status<>'selesai')::int as mine,
      (select title from members where id=$3) as title,
      (select u.email from users u join shops sh on sh.user_id = u.id where sh.id=$1) as owner_email`,
    [shop.id, actor.assigneeId, actor.id]
  );
  const t = await getT();
  const badges: Badges = {};
  if (c?.fresh && can(acc, "pesanan.lihat")) badges.pesanan = { text: t(`${c.fresh} pesanan baru`, `${c.fresh} new order${c.fresh > 1 ? "s" : ""}`), tone: "berry" };
  if (c?.low && can(acc, "persediaan.lihat")) badges.persediaan = { text: t(`${c.low} barang hampir habis`, `${c.low} item${c.low > 1 ? "s" : ""} running low`), tone: "warn" };
  if (c?.mine && (can(acc, "tugas.daftar") || can(acc, "tugas.atur"))) badges.tugas = { text: t(`${c.mine} tugas untukmu`, `${c.mine} task${c.mine > 1 ? "s" : ""} for you`), tone: "iris" };
  return (
    <StudioShell
      initialView={v === "3d" || v === "2d" ? v : null}
      shop={{ name: shop.name, slug: shop.slug, published: shop.published, easy_mode: shop.easy_mode }}
      access={{ role: actor.role, perms: actor.perms, name: actor.name, assigneeId: actor.assigneeId, title: c?.title ?? "" }}
      badges={badges}
      notes={c?.active ?? 4}
      demo={!!c?.owner_email && (c.owner_email === "demo@lumelle.id" || c.owner_email.endsWith("@coba.lumelle.id"))}
    >
      {children}
    </StudioShell>
  );
}
