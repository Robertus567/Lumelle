"use client";
import { useT } from "@/components/common/Lang";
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
  const t = useT();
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
        <p className="s-display text-[1.8rem]">{t("Terima kasih!", "Thank you!")}</p>
        <p className="mt-2" style={{ color: "var(--s-muted)" }}>
          {t("Permintaanmu sudah sampai. Penjual akan menghubungimu untuk membahas harga dan waktu pengerjaan.", "Your request has arrived. The seller will contact you to discuss price and timing.")}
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
        <span className="mb-1.5 block text-[0.95rem] font-semibold">{t("Nama kamu", "Your name")}</span>
        <input name="name" defaultValue={v.name} required minLength={2} maxLength={60} className="s-input" placeholder={t("Contoh: Sinta", "e.g. Sinta")} autoComplete="name" />
      </label>
      <label className="block min-w-0">
        <span className="mb-1.5 block text-[0.95rem] font-semibold">WhatsApp / Instagram</span>
        <input name="contact" defaultValue={v.contact} required minLength={6} maxLength={60} className="s-input" placeholder={t("08xx atau @akun", "08xx or @account")} />
      </label>

      <fieldset className="grid min-w-0 gap-3 @2xl:col-span-2">
        <legend className="mb-1.5 block text-[0.95rem] font-semibold">{t("Mau pesan apa?", "What would you like to order?")}</legend>
        {rows.map((r, i) => {
          const chosen = products.find((p) => p.id === r.pick);
          const own = r.pick === OWN || !products.length;
          return (
            <div key={r.key} data-order-row className="grid min-w-0 gap-2 rounded-[calc(var(--s-radius)*0.7)] p-3" style={{ background: "var(--s-soft)" }}>
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_88px_auto] items-end gap-2 @md:grid-cols-[minmax(0,1fr)_110px_auto]">
                <label className="block min-w-0">
                  <span className="mb-1 block text-[0.82rem] font-semibold" style={{ color: "var(--s-muted)" }}>
                    {t("Barang ", "Item ")}{i + 1}
                  </span>
                  {products.length > 0 ? (
                    <select className="s-input" aria-label={t(`Barang ${i + 1}`, `Item ${i + 1}`)} value={r.pick} onChange={(e) => upd(r.key, { pick: e.target.value })}>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} · {p.price ? rupiah(p.price) : t("harga ditanyakan", "price on request")}
                        </option>
                      ))}
                      <option value={OWN}>{t("Lainnya / custom (tulis sendiri)", "Other / custom (write your own)")}</option>
                    </select>
                  ) : (
                    <input className="s-input" aria-label={t(`Barang ${i + 1}`, `Item ${i + 1}`)} value={r.text} onChange={(e) => upd(r.key, { text: e.target.value })} required minLength={2} maxLength={100} placeholder={t("Tulis barang yang ingin dipesan", "Write the item you want to order")} />
                  )}
                </label>
                <label className="block min-w-0">
                  <span className="mb-1 block text-[0.82rem] font-semibold" style={{ color: "var(--s-muted)" }}>
                    {t("Jumlah", "Qty")}
                  </span>
                  <input
                    className="s-input"
                    aria-label={t(`Jumlah barang ${i + 1}`, `Quantity of item ${i + 1}`)}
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
                  aria-label={t(`Hapus barang ${i + 1}`, `Remove item ${i + 1}`)}
                  disabled={rows.length === 1}
                  onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))}
                >
                  <Trash2 size={18} />
                </button>
              </div>
              {products.length > 0 && own && (
                <input className="s-input" value={r.text} onChange={(e) => upd(r.key, { text: e.target.value })} required minLength={2} maxLength={100} placeholder={t("Tulis barang yang ingin dipesan", "Write the item you want to order")} aria-label={t(`Barang ${i + 1} (tulis sendiri)`, `Item ${i + 1} (custom)`)} />
              )}
              {chosen && (
                <p className="text-[0.85rem]" style={{ color: "var(--s-muted)" }}>
                  {chosen.stock > 0 ? t(`Tersedia ${chosen.stock}`, `Available ${chosen.stock}`) : chosen.made_to_order ? t("Dibuat setelah dipesan", "Made to order") : t("Sedang habis, bisa dipesan dulu", "Out of stock, can still be ordered")}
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
            <Plus size={17} />{t(" Tambah barang", " Add item")}
          </button>
          {total > 0 && (
            <p className="text-[0.95rem]" style={{ color: "var(--s-muted)" }}>
              {allPriced ? t("Perkiraan total", "Estimated total") : t("Perkiraan total (belum termasuk barang custom)", "Estimated total (excluding custom items)")}: <b style={{ color: "var(--s-ink)" }}>{rupiah(total)}</b>
            </p>
          )}
        </div>
      </fieldset>

      <label className="block min-w-0">
        <span className="mb-1.5 block text-[0.95rem] font-semibold">{t("Dibutuhkan tanggal", "Needed by")}</span>
        <input name="due" type="date" min={today} defaultValue={v.due} className="s-input" />
      </label>
      <label className="block min-w-0 @2xl:col-span-2">
        <span className="mb-1.5 block text-[0.95rem] font-semibold">{t("Catatan (warna, ukuran, dll.)", "Notes (color, size, etc.)")}</span>
        <textarea name="notes" defaultValue={v.notes} maxLength={600} rows={3} className="s-input" placeholder={t("Contoh: warna biru muda, tinggi sekitar 20 cm", "e.g. light blue, about 20 cm tall")} />
      </label>
      <div className="flex flex-col gap-3 @2xl:col-span-2 @xl:flex-row @xl:items-center @xl:justify-between">
        <p className="text-[0.95rem]" style={{ color: "var(--s-muted)" }}>
          {t("Tidak ada pembayaran di sini. Penjual akan menghubungimu lebih dulu.", "No payment here. The seller will contact you first.")}
        </p>
        <div className="flex flex-wrap items-center justify-end gap-3">
          {state?.error && (
            <span className="text-[0.95rem] font-semibold text-[#c0392b]" role="alert">
              {state.error}
            </span>
          )}
          <button className="s-btn w-full justify-center @xl:w-auto" disabled={pending || preview}>
            {pending ? t("Mengirim…", "Sending…") : t("Kirim permintaan", "Send request")}
          </button>
        </div>
      </div>
    </form>
  );
}
