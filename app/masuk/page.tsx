import { redirect } from "next/navigation";
import { getActor } from "@/lib/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/AuthForms";

export const metadata = { title: "Masuk" };

export default async function Masuk() {
  if (await getActor()) redirect("/studio");
  return (
    <AuthShell title="Selamat datang kembali" desc="Masuk untuk melanjutkan pekerjaan di studiomu.">
      <LoginForm />
    </AuthShell>
  );
}
