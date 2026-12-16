"use client";
import { useT } from "@/components/common/Lang";
import { useActionState } from "react";
import Link from "next/link";
import { login, register, loginDemo, loginDemoStaff, type FormState } from "@/lib/actions/auth";
import { Field, YarnLoader } from "@/components/ui";

export function LoginForm() {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(login, undefined);
  return (
    <>
      <form action={action} className="grid gap-5">
        <Field label={t("Email atau username", "Email or username")} hint={t("Pemilik toko masuk dengan email. Karyawan masuk dengan username dari pemilik.", "Shop owners sign in with email. Employees sign in with the username from the owner.")}>
          <input name="email" type="text" required autoComplete="username" autoCapitalize="none" spellCheck={false} defaultValue={state?.fields?.email} className="input" placeholder={t("nama@email.com atau sari.looma", "name@email.com or sari.looma")} />
        </Field>
        <Field label={t("Kata sandi", "Password")}>
          <input name="password" type="password" required autoComplete="current-password" className="input" placeholder={t("Minimal 8 karakter", "At least 8 characters")} />
        </Field>
        {state?.error && <p role="alert" className="rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad">{state.error}</p>}
        <button className="btn btn-primary w-full" disabled={pending}>{pending ? <YarnLoader /> : t("Masuk ke studio", "Sign in to the studio")}</button>
      </form>
      <div className="my-6 flex items-center gap-4 text-[0.95rem] text-ink-3"><span className="stitch-line flex-1" />{t("atau", "or")}<span className="stitch-line flex-1" /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <form action={loginDemo}>
          <button className="btn btn-soft w-full" data-sfx="click">{t("Coba sebagai pemilik", "Try as the owner")}</button>
        </form>
        <form action={loginDemoStaff}>
          <button className="btn btn-ghost w-full" data-sfx="click">{t("Coba sebagai karyawan", "Try as an employee")}</button>
        </form>
      </div>
      <p className="mt-2 text-center text-[0.86rem] text-ink-3">{t("Akun demo toko “Looma”. Karyawan hanya melihat fitur yang diizinkan pemilik.", "Demo account for the shop “Looma”. Employees only see the features the owner allows.")}</p>
      <p className="mt-8 text-center text-ink-2">{t("Belum punya akun? ", "Don't have an account? ")}<Link href="/daftar" className="link-stitch font-semibold text-berry">{t("Daftar gratis", "Sign up free")}</Link></p>
    </>
  );
}

export function RegisterForm() {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(register, undefined);
  return (
    <>
      <form action={action} className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("Nama kamu", "Your name")}>
            <input name="name" required minLength={2} autoComplete="name" defaultValue={state?.fields?.name} className="input" placeholder="Rina" />
          </Field>
          <Field label={t("Nama toko", "Shop name")}>
            <input name="shop" required minLength={3} defaultValue={state?.fields?.shop} className="input" placeholder="Looma" />
          </Field>
        </div>
        <Field label={t("Email", "Email")}>
          <input name="email" type="email" required autoComplete="email" defaultValue={state?.fields?.email} className="input" placeholder={t("nama@email.com", "name@email.com")} />
        </Field>
        <Field label={t("Kata sandi", "Password")} hint={t("Minimal 8 karakter. Gunakan kombinasi huruf dan angka.", "At least 8 characters. Use a mix of letters and numbers.")}>
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
        </Field>
        {state?.error && <p role="alert" className="rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad">{state.error}</p>}
        <button className="btn btn-primary w-full" disabled={pending}>{pending ? <YarnLoader /> : t("Buat studio saya", "Create my studio")}</button>
      </form>
      <p className="mt-8 text-center text-ink-2">{t("Sudah punya akun? ", "Already have an account? ")}<Link href="/masuk" className="link-stitch font-semibold text-berry">{t("Masuk", "Sign in")}</Link></p>
    </>
  );
}
