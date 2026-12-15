"use client";
import { useActionState, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { submitPublicOrder, type PublicOrderState } from "@/lib/actions/public";
import { rupiah, isoDate } from "@/lib/format";

export type OrderProduct = { id: string; name: string; price: number; stock: number; made_to_order: boolean };

const OWN = "__own";
const MAX_ITEMS = 10;
type Row = { key: number; pick: string; text: string; qty: string };
let seq = 0;

/** Formulir pesan di website toko. Tiap barang masuk ke menu Pesanan sebagai pesanan baru (sumber: web), dikelompokkan per pemesan. */
export function OrderForm({ slug, products, preview }: { slug: string; products: OrderProduct[]; preview?: boolean }) {
  const [state, action, pending] = useActionState<PublicOrderState, FormData>(submitPublicOrder, undefined);
  const first = (): Row => ({ key: ++seq, pick: products[0]?.id ?? OWN, text: "", qty: "1" });
  // daftar barang disimpan di state, jadi tidak hilang saat pengiriman gagal
  const [rows, setRows] = useState<Row[]>(() => [first()]);
  const upd = (key: number, p: Partial<Row>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...p } : x)));
  // isian lain dikembalikan bila kirim gagal (React mengosongkan formulir setelah dikirim)
  const v = state?.values ?? {};
  const [today, setToday] = useState<string>();
  useEffect(() => setToday(isoDate(new Date())), []);
  const items = rows.map((r) => (r.pick === OWN || !products.length ? { product: r.text, quantity: r.qty } : { product_id: r.pick, quantity: r.qty }));
  const total = rows.reduce((s, r) => s + (products.find((p) => p.id === r.pick)?.price ?? 0) * (Number(r.qty) || 0), 0);
  const allPriced = rows.every((r) => !!products.find((p) => p.id === r.pick)?.price);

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
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="block min-w-0">
        <span className="mb-1.5 block text-[0.95rem] font-semibold">Nama kamu</span>
        <input name="name" defaultValue={v.name} required minLength={2} maxLength={60} className="s-input" placeholder="Contoh: Sinta" autoComplete="name" />
      </label>
      <label className="block min-w-0">
        <span className="mb-1.5 block text-[0.95rem] font-semibold">WhatsApp / Instagram</span>
        <input name="contact" defaultValue={v.contact} required minLength={6} maxLength={60} className="s-input" placeholder="08xx atau @akun" />
      </label>

      <fieldset className="grid min-w-0 gap-3 @2xl:col-span-2">
        <legend className="mb-1.5 block text-[0.95rem] font-semibold">Mau pesan apa?</legend>
        {rows.map((r, i) => {
          const chosen = products.find((p) => p.id === r.pick);
          const own = r.pick === OWN || !products.length;
          return (
            <div key={r.key} data-order-row className="grid min-w-0 gap-2 rounded-[calc(var(--s-radius)*0.7)] p-3" style={{ background: "var(--s-soft)" }}>
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_88px_auto] items-end gap-2 @md:grid-cols-[minmax(0,1fr)_110px_auto]">
                <label className="block min-w-0">
                  <span className="mb-1 block text-[0.82rem] font-semibold" style={{ color: "var(--s-muted)" }}>
                    Barang {i + 1}
                  </span>
                  {products.length > 0 ? (
                    <select className="s-input" aria-label={`Barang ${i + 1}`} value={r.pick} onChange={(e) => upd(r.key, { pick: e.target.value })}>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} · {p.price ? rupiah(p.price) : "harga ditanyakan"}
                        </option>
                      ))}
                      <option value={OWN}>Lainnya / custom (tulis sendiri)</option>
                    </select>
                  ) : (
                    <input className="s-input" aria-label={`Barang ${i + 1}`} value={r.text} onChange={(e) => upd(r.key, { text: e.target.value })} required minLength={2} maxLength={100} placeholder="Tulis barang yang ingin dipesan" />
                  )}
                </label>
                <label className="block min-w-0">
                  <span className="mb-1 block text-[0.82rem] font-semibold" style={{ color: "var(--s-muted)" }}>
                    Jumlah
                  </span>
                  <input
                    className="s-input"
                    aria-label={`Jumlah barang ${i + 1}`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={1000}
                    value={r.qty}
                    onChange={(e) => upd(r.key, { qty: e.target.value.replace(/[^0-9]/g, "").slice(0, 4) })}
                  />
                </label>
                <button
                  type="button"
                  className="mb-1 grid h-10 w-10 place-items-center rounded-full disabled:opacity-30"
                  style={{ color: "var(--s-muted)" }}
                  aria-label={`Hapus barang ${i + 1}`}
                  disabled={rows.length === 1}
                  onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))}
                >
                  <Trash2 size={18} />
                </button>
              </div>
              {products.length > 0 && own && (
                <input className="s-input" value={r.text} onChange={(e) => upd(r.key, { text: e.target.value })} required minLength={2} maxLength={100} placeholder="Tulis barang yang ingin dipesan" aria-label={`Barang ${i + 1} (tulis sendiri)`} />
              )}
              {chosen && (
                <p className="text-[0.85rem]" style={{ color: "var(--s-muted)" }}>
                  {chosen.stock > 0 ? `Tersedia ${chosen.stock}` : chosen.made_to_order ? "Dibuat setelah dipesan" : "Sedang habis, bisa dipesan dulu"}
                </p>
              )}
            </div>
          );
        })}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            className="s-btn s-btn-ghost"
            disabled={rows.length >= MAX_ITEMS}
            onClick={() => setRows((x) => [...x, first()])}
          >
            <Plus size={17} /> Tambah barang
          </button>
          {total > 0 && (
            <p className="text-[0.95rem]" style={{ color: "var(--s-muted)" }}>
              {allPriced ? "Perkiraan total" : "Perkiraan total (belum termasuk barang custom)"}: <b style={{ color: "var(--s-ink)" }}>{rupiah(total)}</b>
            </p>
          )}
        </div>
      </fieldset>

      <label className="block min-w-0">
        <span className="mb-1.5 block text-[0.95rem] font-semibold">Dibutuhkan tanggal</span>
        <input name="due" type="date" min={today} defaultValue={v.due} className="s-input" />
      </label>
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
