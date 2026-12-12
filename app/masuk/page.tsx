import { redirect } from "next/navigation";
import { getUserId } from "@/lib/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/AuthForms";

export const metadata = { title: "Masuk" };

export default async function Masuk() {
  if (await getUserId()) redirect("/studio");
  return (
    <AuthShell title="Selamat datang kembali" desc="Masuk untuk melanjutkan pekerjaan di studiomu.">
      <LoginForm />
    </AuthShell>
  );
}
