import { cookies } from "next/headers";
import { requireShop } from "@/lib/auth";
import { one } from "@/lib/db";
import { StudioShell } from "@/components/studio/StudioShell";

export const dynamic = "force-dynamic";

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const shop = await requireShop();
  const user = await one<{ name: string }>("select name from users where id=$1", [shop.user_id]);
  const jar = await cookies();
  const v = jar.get("lumelle_view")?.value;
  return (
    <StudioShell
      initialView={v === "3d" || v === "2d" ? v : null}
      shop={{ name: shop.name, slug: shop.slug, published: shop.published, easy_mode: shop.easy_mode, ownerName: user?.name ?? "" }}
    >
      {children}
    </StudioShell>
  );
}
