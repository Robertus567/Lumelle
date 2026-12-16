"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, ShoppingBag, ListChecks, CheckCircle2, PackageX, X } from "lucide-react";
import { getMyNotifications, markNotificationsRead, type Notif } from "@/lib/actions/team";
import { useT } from "@/components/common/Lang";
import { cx } from "@/components/ui";

function ago(iso: string, t: ReturnType<typeof useT>) {
  const d = new Date(iso.replace(" ", "T"));
  const m = Math.max(0, Math.round((Date.now() - d.getTime()) / 60_000));
  if (m < 1) return t("baru saja", "just now");
  if (m < 60) return t(`${m} menit lalu`, `${m} min ago`);
  const h = Math.round(m / 60);
  if (h < 24) return t(`${h} jam lalu`, `${h} h ago`);
  const days = Math.round(h / 24);
  return t(`${days} hari lalu`, `${days} d ago`);
}

const ICON: Record<string, typeof Bell> = { order: ShoppingBag, task: ListChecks, done: CheckCircle2, stock: PackageX };

/** Lonceng notifikasi per pengguna (pemilik atau anggota tim). Diperbarui tiap 30 detik. */
export function NotificationBell({ className }: { className?: string }) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notif[]>([]);
  const [unread, setUnread] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxH: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);

  const load = useCallback(async () => {
    const r = await getMyNotifications().catch(() => null);
    if (r && r.ok) {
      setItems(r.items);
      setUnread(r.unread);
    }
  }, []);
  useEffect(() => {
    load();
    const id = window.setInterval(() => document.visibilityState === "visible" && load(), 30_000);
    return () => window.clearInterval(id);
  }, [load]);
  /** Letak panel dihitung dari posisi lonceng dan dijepit ke dalam layar, jadi aman di
   *  semua ukuran: di layar sempit panel melebar penuh (sisa 8px kiri-kanan), di layar
   *  lebar panel rata kanan dengan lonceng tanpa pernah keluar dari tepi kiri. */
  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = vv?.width ?? document.documentElement.clientWidth;
    const vh = vv?.height ?? window.innerHeight;
    const gap = 8;
    const width = vw < 520 ? vw - gap * 2 : Math.min(380, vw - gap * 2);
    const anchorRight = r ? r.right : vw - gap;
    const left = Math.min(Math.max(gap, anchorRight - width), vw - width - gap);
    const top = Math.min(r ? r.bottom + gap : 64, vh - 160);
    const maxH = Math.max(160, Math.min(520, vh - top - gap - 8));
    setPos({ top, left, width, maxH });
  }, []);
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", on);
    window.addEventListener("resize", place);
    window.visualViewport?.addEventListener("resize", place);
    return () => {
      window.removeEventListener("keydown", on);
      window.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("resize", place);
    };
  }, [open, place]);

  const toggle = () => {
    place();
    if (!open) load();
    setOpen(!open);
  };
  const readAll = async () => {
    setItems((x) => x.map((n) => ({ ...n, read: true })));
    setUnread(0);
    await markNotificationsRead();
  };
  const go = async (n: Notif) => {
    setOpen(false);
    if (!n.read) {
      setItems((x) => x.map((y) => (y.id === n.id ? { ...y, read: true } : y)));
      setUnread((u) => Math.max(0, u - 1));
      await markNotificationsRead([n.id]);
    }
    if (n.link) router.push(n.link);
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={cx("btn btn-ghost btn-sm btn-icon relative", className)}
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unread ? t(`Notifikasi, ${unread} belum dibaca`, `Notifications, ${unread} unread`) : t("Notifikasi", "Notifications")}
        title={t("Notifikasi", "Notifications")}
        data-notif-bell
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-berry px-1 text-[0.68rem] leading-none font-bold text-white" data-notif-count>
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open &&
        pos &&
        createPortal(
          <>
            <div className="fixed inset-0 z-[90]" onClick={() => setOpen(false)} />
            <div
              role="dialog"
              aria-label={t("Notifikasi", "Notifications")}
              className="fixed z-[91] flex flex-col overflow-hidden rounded-[20px] border border-line bg-white shadow-[var(--shadow-3)]"
              style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxH }}
              data-notif-panel
            >
              <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
                <p className="min-w-0 truncate font-semibold">{t("Notifikasi", "Notifications")}</p>
                <span className="flex shrink-0 gap-1">
                  {unread > 0 && (
                    <button className="btn btn-xs btn-ghost" onClick={readAll}>
                      <CheckCheck size={14} /> {t("Tandai dibaca", "Mark all read")}
                    </button>
                  )}
                  <button className="btn btn-xs btn-icon btn-ghost" onClick={() => setOpen(false)} aria-label={t("Tutup", "Close")}>
                    <X size={14} />
                  </button>
                </span>
              </div>
              {items.length === 0 ? (
                <p className="px-5 py-10 text-center text-[0.93rem] text-ink-2">{t("Belum ada notifikasi. Pesanan baru dan tugas untukmu akan muncul di sini.", "No notifications yet. New orders and tasks for you will show up here.")}</p>
              ) : (
                <ul className="min-h-0 overflow-y-auto overscroll-contain">
                  {items.map((n) => {
                    const Icon = ICON[n.kind] ?? Bell;
                    return (
                      <li key={n.id}>
                        <button onClick={() => go(n)} className={cx("flex w-full gap-3 border-b border-line/70 px-4 py-3 text-left transition-colors hover:bg-paper-2/70", !n.read && "bg-iris-soft/40")}>
                          <span className={cx("mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full", n.kind === "order" ? "bg-marigold-soft text-marigold" : n.kind === "stock" ? "bg-bad-soft text-bad" : n.kind === "done" ? "bg-teal-soft text-teal" : "bg-iris-soft text-iris-deep")}>
                            <Icon size={16} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[0.93rem] leading-snug font-semibold [overflow-wrap:anywhere]">{n.title}</span>
                            {n.body && <span className="mt-0.5 block text-[0.86rem] leading-snug text-ink-2 [overflow-wrap:anywhere]">{n.body}</span>}
                            <span className="mt-1 block text-[0.78rem] text-ink-3">{ago(n.created_at, t)}</span>
                          </span>
                          {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-berry" aria-label={t("belum dibaca", "unread")} />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </>,
          document.body
        )}
    </>
  );
}
