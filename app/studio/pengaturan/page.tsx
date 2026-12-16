import { titled } from "@/lib/i18n-server";
import { requireActor, accessOf } from "@/lib/auth";
import { can } from "@/lib/perms";
import { aiUsageToday, aiEnabled } from "@/lib/gemini";
import { SettingsView } from "@/components/studio/pages/SettingsView";

export const generateMetadata = titled("Pengaturan", "Settings");

export default async function Pengaturan() {
  const actor = await requireActor();
  const shop = actor.shop;
  const usage = actor.role === "owner" ? await aiUsageToday(shop.id) : null;
  return (
    <SettingsView
      shop={shop}
      me={{ name: actor.name, username: actor.username, role: actor.role }}
      canShop={can(accessOf(actor), "pengaturan.toko")}
      ai={usage ? { enabled: aiEnabled(), ...usage } : null}
    />
  );
}
