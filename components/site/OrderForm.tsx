"use client";
import { useActionState, useEffect, useState } from "react";
import { submitPublicOrder, type PublicOrderState } from "@/lib/actions/public";
import { rupiah, isoDate } from "@/lib/format";

export type OrderProduct = { id: string; name: string; price: number; stock: number; made_to_order: boolean };

/** Formulir pesan di website toko. Hasilnya masuk ke menu Pesanan sebagai pesanan baru (sumber: web). */
export function OrderForm({ slug, products, preview }: { slug: string; products: OrderProduct[]; preview?: boolean }) {
  const [state, action, pending] = useActionState<PublicOrderState, FormData>(submitPublicOrder, undefined);
  const [pick, setPick] = useState<string>(products[0]?.id ?? "__own");
  const own = pick === "__own" || !products.length;
  const chosen = products.find((p) => p.id === pick);
  // isian dikembalikan bila kirim gagal (React mengosongkan formulir setelah dikirim)
  const v = state?.values ?? {};
  const [today, setToday] = useState<string>();
  useEffect(() => setToday(isoDate(new Date())), []);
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
    <form key={state?.n ?? 0} action={preview ? undefined : action} onSubmit={preview ? (e) => e.preventDefault() : undefined} className="s-card grid gap-4 p-5 @md:p-6 @2xl:grid-cols-2 @2xl:p-8">
      <input type="hidden" name="slug" value={slug} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="block min-w-0">
        <span className="mb-1.5 block text-[0.95rem] font-semibold">Nama kamu</span>
        <input name="name" defaultValue={v.name} required minLength={2} maxLength={60} className="s-input" placeholder="Contoh: Sinta" autoComplete="name" />
      </label>
      <label className="block min-w-0">
        <span className="mb-1.5 block text-[0.95rem] font-semibold">WhatsApp / Instagram</span>
        <input name="contact" defaultValue={v.contact} required minLength={6} maxLength={60} className="s-input" placeholder="08xx atau @akun" />
      </label>
      <div className="grid min-w-0 gap-2">
        <label className="block min-w-0">
          <span className="mb-1.5 block text-[0.95rem] font-semibold">Mau pesan apa?</span>
          {products.length > 0 ? (
            <select className="s-input" name={own ? undefined : "product_id"} value={pick} onChange={(e) => setPick(e.target.value)}>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.price ? rupiah(p.price) : "harga ditanyakan"}
                </option>
              ))}
              <option value="__own">Lainnya / custom (tulis sendiri)</option>
            </select>
          ) : (
            <input name="product" defaultValue={v.product} required minLength={2} maxLength={100} className="s-input" placeholder="Tulis barang yang ingin dipesan" />
          )}
        </label>
        {products.length > 0 && own && (
          <input name="product" defaultValue={v.product} required minLength={2} maxLength={100} className="s-input" placeholder="Tulis barang yang ingin dipesan" aria-label="Barang yang ingin dipesan" />
        )}
        {chosen && (
          <p className="text-[0.88rem]" style={{ color: "var(--s-muted)" }}>
            {chosen.stock > 0 ? `Tersedia ${chosen.stock}` : chosen.made_to_order ? "Dibuat setelah dipesan" : "Sedang habis, bisa dipesan dulu"}
          </p>
        )}
      </div>
      <div className="grid min-w-0 grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-3">
        <label className="block min-w-0">
          <span className="mb-1.5 block text-[0.95rem] font-semibold">Jumlah</span>
          <input name="quantity" type="number" inputMode="numeric" min={1} max={1000} defaultValue={v.quantity || 1} className="s-input" />
        </label>
        <label className="block min-w-0">
          <span className="mb-1.5 block text-[0.95rem] font-semibold">Dibutuhkan tanggal</span>
          <input name="due" type="date" min={today} defaultValue={v.due} className="s-input" />
        </label>
      </div>
      <label className="block min-w-0 @2xl:col-span-2">
        <span className="mb-1.5 block text-[0.95rem] font-semibold">Catatan (warna, ukuran, dll.)</span>
        <textarea name="notes" defaultValue={v.notes} maxLength={600} rows={3} className="s-input" placeholder="Contoh: warna biru muda, tinggi sekitar 20 cm" />
      </label>
      <div className="flex flex-col gap-3 @2xl:col-span-2 @xl:flex-row @xl:items-center @xl:justify-between">
        <p className="text-[0.95rem]" style={{ color: "var(--s-muted)" }}>
          Tidak ada pembayaran di sini. Penjual akan menghubungimu lebih dulu.
        </p>
        <div className="flex flex-wrap items-center justify-end gap-3">
          {state?.error && (
            <span className="text-[0.95rem] font-semibold text-[#c0392b]" role="alert">
              {state.error}
            </span>
          )}
          <button className="s-btn w-full justify-center @xl:w-auto" disabled={pending || preview}>
            {pending ? "Mengirim…" : "Kirim permintaan"}
          </button>
        </div>
      </div>
    </form>
  );
}
