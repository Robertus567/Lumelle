import { getT } from "@/lib/i18n-server";
import { titled } from "@/lib/i18n-server";
import { redirect } from "next/navigation";
import { getActor } from "@/lib/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/AuthForms";

export const generateMetadata = titled("Daftar", "Sign up");

export default async function Daftar() {
  const t = await getT();
  if (await getActor()) redirect("/studio");
  return (
    <AuthShell title={t("Buka studio handmade-mu", "Open your handmade studio")} desc={t("Gratis. Tidak perlu kartu atau rekening, tidak ada potongan penjualan.", "Free. No card or bank account needed, no sales commission.")}>
      <RegisterForm />
    </AuthShell>
  );
}
