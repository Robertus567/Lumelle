import { requireShop } from "@/lib/auth";
import { aiUsageToday, aiEnabled } from "@/lib/gemini";
import { SettingsView } from "@/components/studio/pages/SettingsView";

export const metadata = { title: "Pengaturan" };

export default async function Pengaturan() {
  const shop = await requireShop();
  const usage = await aiUsageToday(shop.id);
  return <SettingsView shop={shop} ai={{ enabled: aiEnabled(), ...usage }} />;
}
