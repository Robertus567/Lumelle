import { redirect } from "next/navigation";
import { getUserId } from "@/lib/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/AuthForms";

export const metadata = { title: "Daftar" };

export default async function Daftar() {
  if (await getUserId()) redirect("/studio");
  return (
    <AuthShell title="Buka studio rajutmu" desc="Gratis. Tidak perlu kartu atau rekening, tidak ada potongan penjualan.">
      <RegisterForm />
    </AuthShell>
  );
}
