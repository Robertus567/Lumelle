"use client";
import { useActionState } from "react";
import Link from "next/link";
import { login, register, loginDemo, loginDemoStaff, type FormState } from "@/lib/actions/auth";
import { Field, YarnLoader } from "@/components/ui";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, undefined);
  return (
    <>
      <form action={action} className="grid gap-5">
        <Field label="Email atau username" hint="Pemilik toko masuk dengan email. Karyawan masuk dengan username dari pemilik.">
          <input name="email" type="text" required autoComplete="username" autoCapitalize="none" spellCheck={false} defaultValue={state?.fields?.email} className="input" placeholder="nama@email.com atau sari.kaitkasih" />
        </Field>
        <Field label="Kata sandi">
          <input name="password" type="password" required autoComplete="current-password" className="input" placeholder="Minimal 8 karakter" />
        </Field>
        {state?.error && <p role="alert" className="rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad">{state.error}</p>}
        <button className="btn btn-primary w-full" disabled={pending}>{pending ? <YarnLoader /> : "Masuk ke studio"}</button>
      </form>
      <div className="my-6 flex items-center gap-4 text-[0.95rem] text-ink-3"><span className="stitch-line flex-1" />atau<span className="stitch-line flex-1" /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <form action={loginDemo}>
          <button className="btn btn-soft w-full" data-sfx="click">Coba sebagai pemilik</button>
        </form>
        <form action={loginDemoStaff}>
          <button className="btn btn-ghost w-full" data-sfx="click">Coba sebagai karyawan</button>
        </form>
      </div>
      <p className="mt-2 text-center text-[0.86rem] text-ink-3">Akun demo toko “Kait &amp; Kasih”. Karyawan hanya melihat fitur yang diizinkan pemilik.</p>
      <p className="mt-8 text-center text-ink-2">Belum punya akun? <Link href="/daftar" className="link-stitch font-semibold text-berry">Daftar gratis</Link></p>
    </>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(register, undefined);
  return (
    <>
      <form action={action} className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nama kamu">
            <input name="name" required minLength={2} autoComplete="name" defaultValue={state?.fields?.name} className="input" placeholder="Rina" />
          </Field>
          <Field label="Nama toko">
            <input name="shop" required minLength={3} defaultValue={state?.fields?.shop} className="input" placeholder="Kait & Kasih" />
          </Field>
        </div>
        <Field label="Email">
          <input name="email" type="email" required autoComplete="email" defaultValue={state?.fields?.email} className="input" placeholder="nama@email.com" />
        </Field>
        <Field label="Kata sandi" hint="Minimal 8 karakter. Gunakan kombinasi huruf dan angka.">
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
        </Field>
        {state?.error && <p role="alert" className="rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad">{state.error}</p>}
        <button className="btn btn-primary w-full" disabled={pending}>{pending ? <YarnLoader /> : "Buat studio saya"}</button>
      </form>
      <p className="mt-8 text-center text-ink-2">Sudah punya akun? <Link href="/masuk" className="link-stitch font-semibold text-berry">Masuk</Link></p>
    </>
  );
}
