import { titled } from "@/lib/i18n-server";
import { requirePage } from "@/lib/auth";
import { q } from "@/lib/db";
import { getMembers } from "@/lib/data";
import { UsersView } from "@/components/studio/pages/UsersView";

export const generateMetadata = titled("Kelola Pengguna", "Manage Users");

export default async function Pengguna() {
  const actor = await requirePage("owner");
  const [members, stats] = await Promise.all([
    getMembers(actor.shop.id),
    q<{ assignee_id: string; open: number; done: number }>(
      "select assignee_id, count(*) filter (where status<>'selesai')::int as open, count(*) filter (where status='selesai')::int as done from tasks where shop_id=$1 group by assignee_id",
      [actor.shop.id]
    ),
  ]);
  return <UsersView members={members} stats={Object.fromEntries(stats.map((s) => [s.assignee_id, { open: s.open, done: s.done }]))} shopSlug={actor.shop.slug} />;
}
