import { redirect } from "next/navigation";
import { getActor } from "@/lib/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/AuthForms";

export const metadata = { title: "Daftar" };

export default async function Daftar() {
  if (await getActor()) redirect("/studio");
  return (
    <AuthShell title="Buka studio handmade-mu" desc="Gratis. Tidak perlu kartu atau rekening, tidak ada potongan penjualan.">
      <RegisterForm />
    </AuthShell>
  );
}
