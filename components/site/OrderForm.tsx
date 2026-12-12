"use client";
import { useActionState } from "react";
import { submitPublicOrder, type PublicOrderState } from "@/lib/actions/public";

export function OrderForm({ slug, products, preview }: { slug: string; products: string[]; preview?: boolean }) {
  const [state, action, pending] = useActionState<PublicOrderState, FormData>(submitPublicOrder, undefined);
  if (state?.ok) {
    return (
      <div className="s-card p-8 text-center" role="status">
        <p className="s-display text-[1.8rem]">Terima kasih!</p>
        <p className="mt-2" style={{ color: "var(--s-muted)" }}>
          Permintaanmu sudah sampai. Penjual akan menghubungimu untuk membahas harga dan waktu pengerjaan.
        </p>
      </div>
    );
  }
  return (
    <form action={preview ? undefined : action} onSubmit={preview ? (e) => e.preventDefault() : undefined} className="s-card grid gap-4 p-6 @2xl:grid-cols-2 @2xl:p-8">
      <input type="hidden" name="slug" value={slug} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="block">
        <span className="mb-1.5 block text-[0.95rem] font-semibold">Nama kamu</span>
        <input name="name" required minLength={2} maxLength={60} className="s-input" placeholder="Contoh: Sinta" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[0.95rem] font-semibold">WhatsApp / Instagram</span>
        <input name="contact" required minLength={6} maxLength={60} className="s-input" placeholder="08xx atau @akun" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[0.95rem] font-semibold">Mau pesan apa?</span>
        <input name="product" required list={`p-${slug}`} maxLength={100} className="s-input" placeholder="Pilih atau tulis sendiri" />
        <datalist id={`p-${slug}`}>
          {products.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className="block">
          <span className="mb-1.5 block text-[0.95rem] font-semibold">Jumlah</span>
          <input name="quantity" type="number" min={1} max={1000} defaultValue={1} className="s-input" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[0.95rem] font-semibold">Dibutuhkan</span>
          <input name="due" type="date" className="s-input" />
        </label>
      </div>
      <label className="block @2xl:col-span-2">
        <span className="mb-1.5 block text-[0.95rem] font-semibold">Catatan (warna, ukuran, dll.)</span>
        <textarea name="notes" maxLength={600} rows={3} className="s-input" placeholder="Contoh: warna biru muda, tinggi sekitar 20 cm" />
      </label>
      <p className="text-[0.95rem] @2xl:col-span-1" style={{ color: "var(--s-muted)" }}>
        Tidak ada pembayaran di sini. Penjual akan menghubungimu lebih dulu.
      </p>
      <div className="flex items-center justify-end gap-3 @2xl:col-span-1">
        {state?.error && <span className="text-[0.95rem] font-semibold text-[#c0392b]">{state.error}</span>}
        <button className="s-btn" disabled={pending || preview}>
          {pending ? "Mengirim…" : "Kirim permintaan"}
        </button>
      </div>
    </form>
  );
}
