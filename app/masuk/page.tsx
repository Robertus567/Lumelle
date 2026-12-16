import { getT } from "@/lib/i18n-server";
import { titled } from "@/lib/i18n-server";
import { redirect } from "next/navigation";
import { getActor } from "@/lib/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/AuthForms";

export const generateMetadata = titled("Masuk", "Sign in");

export default async function Masuk() {
  const t = await getT();
  if (await getActor()) redirect("/studio");
  return (
    <AuthShell title={t("Selamat datang kembali", "Welcome back")} desc={t("Masuk untuk melanjutkan pekerjaan di studiomu.", "Sign in to continue working in your studio.")}>
      <LoginForm />
    </AuthShell>
  );
}
