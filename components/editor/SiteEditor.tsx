"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useDraggable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  GripVertical,
  Monitor,
  Tablet,
  Smartphone,
  Undo2,
  Redo2,
  Check,
  Globe,
  ExternalLink,
  Plus,
  Layers,
  PenLine,
  Palette,
  Sparkles,
  PanelTop,
  Menu as MenuIcon,
  Megaphone,
  BookHeart,
  Type,
  Star,
  Hash,
  ShoppingBag,
  Images,
  ListOrdered,
  Quote,
  MousePointerClick,
  ClipboardList,
  Phone,
  HelpCircle,
  X,
  MousePointer2,
  CloudOff,
  type LucideIcon,
} from "lucide-react";
import { BLOCK_DEFS, BLOCK_GROUPS, BLOCK_ORDER, THEMES, makeBlock, type Block, type BlockType, type ThemeId } from "@/lib/blocks";
import { saveSite, publishSite } from "@/lib/actions/studio";
import { aiWriteProfile } from "@/lib/actions/ai";
import { SiteRenderer, type SiteShop, type SiteProduct } from "@/components/site/SiteRenderer";
import { EditScope } from "@/components/site/Editable";
import { NavEditor, LinksEditor, CardsEditor, LinkPicker } from "./ListEditors";
import { Logo, Modal, Field, AiSource, YarnLoader, Badge, SoundToggle, ToastProvider, useToast, useConfirm, cx } from "@/components/ui";
import { play } from "@/lib/client/sfx";

const ICONS: Record<BlockType, LucideIcon> = {
  navbar: MenuIcon,
  hero: PanelTop,
  announce: Megaphone,
  about: BookHeart,
  text: Type,
  features: Star,
  stats: Hash,
  catalog: ShoppingBag,
  gallery: Images,
  process: ListOrdered,
  testimonials: Quote,
  cta: MousePointerClick,
  order: ClipboardList,
  contact: Phone,
  faq: HelpCircle,
};
const GROUP_COLOR: Record<string, string> = { Pembuka: "#9B2C5E", Cerita: "#5B4BB5", Jualan: "#D9841C", Info: "#1E7C74" };

const DEVICES = {
  desktop: { w: 1280, label: "Laptop", icon: Monitor },
  tablet: { w: 820, label: "Tablet", icon: Tablet },
  hp: { w: 390, label: "HP", icon: Smartphone },
} as const;
type Device = keyof typeof DEVICES;
type Tab = "tambah" | "susunan" | "ubah" | "tema";

const snippet = (b: Block) => {
  const v = b.props.title || b.props.text || b.props.eyebrow || b.props.n1 || "";
  return v.length > 34 ? v.slice(0, 34) + "…" : v;
};

export function SiteEditor(props: { shop: SiteShop; published: boolean; canPublish: boolean; initialBlocks: Block[]; products: SiteProduct[] }) {
  return (
    <ToastProvider>
      <EditorInner {...props} />
    </ToastProvider>
  );
}

function EditorInner({ shop, published: initialPublished, canPublish, initialBlocks, products }: { shop: SiteShop; published: boolean; canPublish: boolean; initialBlocks: Block[]; products: SiteProduct[] }) {
  const [blocks, setBlocks] = useState<Block[]>(initialBlocks);
  const [theme, setTheme] = useState<ThemeId>((shop.theme in THEMES ? shop.theme : "hangat") as ThemeId);
  const [selected, setSelected] = useState<string | null>(null);
  const [focusField, setFocusField] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [tab, setTab] = useState<Tab>("tambah");
  const [sheet, setSheet] = useState(false);
  const [save, setSave] = useState<"idle" | "dirty" | "saving" | "saved" | "error">("idle");
  const [published, setPublished] = useState(initialPublished);
  const [slug, setSlug] = useState(shop.slug);
  const [publishOpen, setPublishOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [drag, setDrag] = useState<{ kind: "new"; type: BlockType } | { kind: "move"; id: string } | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const toast = useToast();
  const [ask, confirmNode] = useConfirm();

  /* ---------- Riwayat (urungkan / ulangi) ---------- */
  const past = useRef<Block[][]>([]);
  const future = useRef<Block[][]>([]);
  const lastTextKey = useRef<{ key: string; at: number } | null>(null);
  const [, bump] = useState(0);
  const commit = useCallback((next: Block[] | ((b: Block[]) => Block[]), textKey?: string) => {
    setBlocks((cur) => {
      const raw = typeof next === "function" ? next(cur) : next;
      // Menu Atas selalu paling atas
      const value = [...raw.filter((b) => b.type === "navbar"), ...raw.filter((b) => b.type !== "navbar")];
      const now = Date.now();
      const sameTyping = textKey && lastTextKey.current?.key === textKey && now - lastTextKey.current.at < 1500;
      if (!sameTyping) {
        past.current = [...past.current.slice(-49), cur];
        future.current = [];
      }
      lastTextKey.current = textKey ? { key: textKey, at: now } : null;
      return value;
    });
    bump((x) => x + 1);
  }, []);
  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    setBlocks((cur) => {
      future.current.push(cur);
      return prev;
    });
    lastTextKey.current = null;
    bump((x) => x + 1);
  }, []);
  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    setBlocks((cur) => {
      past.current.push(cur);
      return next;
    });
    lastTextKey.current = null;
    bump((x) => x + 1);
  }, []);

  /* ---------- Simpan otomatis ---------- */
  const first = useRef(true);
  const saveNow = useCallback(
    async (b: Block[], t: ThemeId) => {
      setSave("saving");
      const r = await saveSite(b, t);
      setSave(r.ok ? "saved" : "error");
      if (!r.ok) toast(r.error, "bad");
      return r.ok;
    },
    [toast]
  );
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSave("dirty");
    const t = setTimeout(() => void saveNow(blocks, theme), 1200);
    return () => clearTimeout(t);
  }, [blocks, theme, saveNow]);
  useEffect(() => {
    const f = (e: BeforeUnloadEvent) => {
      if (save === "dirty" || save === "saving") e.preventDefault();
    };
    window.addEventListener("beforeunload", f);
    return () => window.removeEventListener("beforeunload", f);
  }, [save]);

  /* ---------- Pintasan keyboard ---------- */
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveNow(blocks, theme).then((ok) => ok && toast("Tersimpan"));
      } else if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if (e.key === "Escape" && !typing) setSelected(null);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [blocks, theme, saveNow, undo, redo, toast]);

  /* ---------- Operasi blok ---------- */
  const scrollToBlock = (id: string) =>
    requestAnimationFrame(() => document.querySelector(`[data-block-id="${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }));

  const insert = (type: BlockType, at?: number) => {
    const b = makeBlock(type);
    commit((x) => {
      const sel = selected ? x.findIndex((y) => y.id === selected) : -1;
      const i = at ?? (sel >= 0 ? sel + 1 : x.length);
      return [...x.slice(0, i), b, ...x.slice(i)];
    });
    setSelected(b.id);
    play("success");
    scrollToBlock(b.id);
  };
  const move = (id: string, d: number) =>
    commit((x) => {
      const i = x.findIndex((b) => b.id === id);
      const j = i + d;
      return i < 0 || j < 0 || j >= x.length ? x : arrayMove(x, i, j);
    });
  const duplicate = (id: string) => {
    const src = blocks.find((b) => b.id === id);
    if (!src || src.type === "navbar") return;
    const b = makeBlock(src.type, src.props);
    commit((x) => {
      const i = x.findIndex((y) => y.id === id);
      return [...x.slice(0, i + 1), b, ...x.slice(i + 1)];
    });
    setSelected(b.id);
    scrollToBlock(b.id);
  };
  const remove = async (id: string) => {
    const b = blocks.find((x) => x.id === id);
    if (!b || b.type === "navbar") return;
    if (!(await ask(`Hapus widget "${BLOCK_DEFS[b.type].label}" dari halaman? Kamu masih bisa mengurungkannya dengan tombol Urungkan.`))) return;
    commit((x) => x.filter((y) => y.id !== id));
    if (selected === id) setSelected(null);
  };
  const setProp = useCallback(
    (blockId: string, key: string, value: string) => commit((x) => x.map((b) => (b.id === blockId ? { ...b, props: { ...b.props, [key]: value } } : b)), `${blockId}:${key}`),
    [commit]
  );
  const select = (id: string, openEdit = false) => {
    setSelected(id);
    if (openEdit || (typeof window !== "undefined" && window.innerWidth >= 1024)) setTab("ubah");
    if (openEdit && window.innerWidth < 1024) setSheet(true);
  };

  /* ---------- Seret & taruh di kanvas (berdasarkan posisi kursor, aman untuk kanvas yang diperkecil) ---------- */
  const scroller = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const raf = useRef(0);
  const lastIdx = useRef<number | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));

  const computeIndex = () => {
    const el = scroller.current;
    const pt = pointer.current;
    if (!el || !pt) return null;
    const r = el.getBoundingClientRect();
    if (pt.x < r.left || pt.x > r.right || pt.y < r.top - 40 || pt.y > r.bottom + 40) return null;
    const items = Array.from(el.querySelectorAll<HTMLElement>("[data-block-id]"));
    for (let i = 0; i < items.length; i++) {
      const b = items[i].getBoundingClientRect();
      if (pt.y < b.top + b.height / 2) return i;
    }
    return items.length;
  };

  const loop = () => {
    const el = scroller.current;
    const pt = pointer.current;
    if (el && pt) {
      const r = el.getBoundingClientRect();
      const inX = pt.x >= r.left && pt.x <= r.right;
      const edge = 90;
      if (inX && pt.y < r.top + edge) el.scrollTop -= Math.min(28, 6 + (r.top + edge - pt.y) * 0.3);
      else if (inX && pt.y > r.bottom - edge) el.scrollTop += Math.min(28, 6 + (pt.y - (r.bottom - edge)) * 0.3);
      const idx = computeIndex();
      if (idx !== lastIdx.current) {
        lastIdx.current = idx;
        setDropIndex(idx);
      }
    }
    raf.current = requestAnimationFrame(loop);
  };

  const onPointerMove = (e: PointerEvent) => (pointer.current = { x: e.clientX, y: e.clientY });

  const onDragStart = (e: DragStartEvent) => {
    const id = String(e.active.id);
    const ev = e.activatorEvent as PointerEvent;
    if (ev && "clientX" in ev) pointer.current = { x: ev.clientX, y: ev.clientY };
    setDrag(id.startsWith("new:") ? { kind: "new", type: id.slice(4) as BlockType } : { kind: "move", id: id.slice(4) });
    window.addEventListener("pointermove", onPointerMove);
    raf.current = requestAnimationFrame(loop);
    if (id.startsWith("new:") && window.innerWidth < 1024) setSheet(false);
  };
  const stopDrag = () => {
    cancelAnimationFrame(raf.current);
    window.removeEventListener("pointermove", onPointerMove);
    pointer.current = null;
    lastIdx.current = null;
    setDrag(null);
    setDropIndex(null);
  };
  const onDragEnd = (_: DragEndEvent) => {
    const idx = computeIndex();
    const d = drag;
    stopDrag();
    if (idx === null || !d) return;
    if (d.kind === "new") insert(d.type, idx);
    else {
      const from = blocks.findIndex((b) => b.id === d.id);
      if (from < 0) return;
      const to = idx > from ? idx - 1 : idx;
      if (to !== from) {
        commit((x) => arrayMove(x, from, to));
        play("toggle");
      }
    }
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /* ---------- Ukuran kanvas sesuai perangkat ---------- */
  const [avail, setAvail] = useState(1000);
  const [innerH, setInnerH] = useState(800);
  const inner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAvail(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setInnerH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const devW = DEVICES[device].w;
  const pad = avail < 640 ? 16 : 48;
  const scale = Math.min(1, (avail - pad) / devW);

  const sel = blocks.find((b) => b.id === selected) ?? null;
  const previewShop = useMemo(() => ({ ...shop, theme }), [shop, theme]);

  const onFocusField = useCallback((blockId: string, key: string) => {
    setSelected(blockId);
    setFocusField(`${blockId}:${key}`);
    if (window.innerWidth >= 1024) setTab("ubah");
  }, []);

  const renderBlock = (b: Block, node: React.ReactNode) => {
    const i = blocks.findIndex((x) => x.id === b.id);
    return (
      <CanvasBlock
        block={b}
        index={i}
        total={blocks.length}
        selected={selected === b.id}
        dimmed={drag?.kind === "move" && drag.id === b.id}
        dropBefore={dropIndex === i}
        dropAfter={dropIndex === blocks.length && i === blocks.length - 1}
        scale={scale}
        onSelect={() => select(b.id)}
        onEdit={() => select(b.id, true)}
        onUp={() => move(b.id, -1)}
        onDown={() => move(b.id, 1)}
        onCopy={() => duplicate(b.id)}
        onDelete={() => remove(b.id)}
      >
        <EditScope value={{ blockId: b.id, selected: selected === b.id, onChange: setProp, onFocusField }}>{node}</EditScope>
      </CanvasBlock>
    );
  };

  const sidebar = (
    <Sidebar
      tab={tab}
      setTab={setTab}
      blocks={blocks}
      selected={sel}
      focusField={focusField}
      theme={theme}
      onTheme={(t) => {
        setTheme(t);
        play("toggle");
      }}
      onAdd={(t) => {
        insert(t);
        setSheet(false);
      }}
      onSelect={(id) => {
        setSelected(id);
        setTab("ubah");
        scrollToBlock(id);
      }}
      onReorder={(from, to) => commit((x) => arrayMove(x, from, to))}
      onCopy={duplicate}
      onDelete={remove}
      onProp={setProp}
      onAi={() => setAiOpen(true)}
      shop={shop}
      products={products}
    />
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-paper text-ink">
      {/* Bilah atas */}
      <header className="relative z-30 flex h-[60px] shrink-0 items-center gap-2 border-b border-line bg-white/90 px-2.5 backdrop-blur sm:gap-3 sm:px-4">
        <Link href="/studio/website" className="btn btn-ghost btn-sm !px-2.5" title="Kembali ke studio">
          <ArrowLeft size={18} /> <span className="hidden md:inline">Studio</span>
        </Link>
        <div className="hidden min-w-0 items-center gap-2.5 lg:flex">
          <Logo size={28} withText={false} />
          <div className="min-w-0">
            <p className="truncate text-[0.95rem] leading-tight font-semibold">{shop.name}</p>
            <p className="text-[0.76rem] leading-tight text-ink-3">Editor website</p>
          </div>
        </div>
        <div className="mx-auto flex items-center rounded-[12px] border border-line bg-paper-2 p-1" role="radiogroup" aria-label="Ukuran layar">
          {(Object.keys(DEVICES) as Device[]).map((d) => {
            const D = DEVICES[d];
            return (
              <button
                key={d}
                role="radio"
                aria-checked={device === d}
                onClick={() => setDevice(d)}
                title={`Lihat sebagai ${D.label}`}
                className={cx("flex h-9 items-center gap-1.5 rounded-[9px] px-2.5 text-[0.86rem] font-semibold transition-colors", device === d ? "bg-ink text-white" : "text-ink-2 hover:text-ink")}
              >
                <D.icon size={16} /> <span className="hidden xl:inline">{D.label}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1">
          <button className="btn btn-ghost btn-sm btn-icon" onClick={undo} disabled={!past.current.length} title="Urungkan (Ctrl+Z)" aria-label="Urungkan">
            <Undo2 size={17} />
          </button>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={redo} disabled={!future.current.length} title="Ulangi (Ctrl+Y)" aria-label="Ulangi">
            <Redo2 size={17} />
          </button>
        </div>
        <span className="hidden min-w-[104px] items-center gap-1.5 text-[0.84rem] font-semibold text-ink-2 lg:flex" aria-live="polite">
          {save === "saving" || save === "dirty" ? (
            <>
              <YarnLoader size={15} className="text-iris" /> Menyimpan…
            </>
          ) : save === "saved" ? (
            <>
              <Check size={15} className="text-ok" /> Tersimpan
            </>
          ) : save === "error" ? (
            <>
              <CloudOff size={15} className="text-bad" /> Gagal simpan
            </>
          ) : null}
        </span>
        <SoundToggle className="hidden lg:grid" />
        {published && (
          <a href={`/s/${slug}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm hidden lg:inline-flex">
            <ExternalLink size={16} /> Lihat
          </a>
        )}
        {canPublish ? (
          <button className={cx("btn btn-sm", published ? "btn-soft" : "btn-primary")} onClick={() => setPublishOpen(true)}>
            <Globe size={16} /> <span className="hidden sm:inline">{published ? "Terbit" : "Terbitkan"}</span>
          </button>
        ) : (
          <Badge tone={published ? "teal" : "plain"}>{published ? "Terbit" : "Draf"}</Badge>
        )}
      </header>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={stopDrag} autoScroll={false}>
        <div className="flex min-h-0 flex-1">
          {/* Sidebar (laptop) */}
          <aside className="hidden w-[320px] shrink-0 flex-col border-r border-line bg-white lg:flex">{sidebar}</aside>

          {/* Kanvas */}
          <main
            ref={scroller}
            className="relative min-w-0 flex-1 overflow-x-hidden overflow-y-auto"
            style={{ backgroundColor: "#EEE9F1", backgroundImage: "radial-gradient(#d9d0e0 1px, transparent 1px)", backgroundSize: "18px 18px" }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelected(null);
            }}
          >
            <div className="mx-auto py-6 pb-28 lg:pb-10" style={{ width: devW * scale }}>
              <div
                className="overflow-hidden rounded-[14px] bg-white shadow-[0_20px_50px_-20px_rgba(36,27,47,.35),0_0_0_1px_rgba(36,27,47,.08)]"
                style={{ height: innerH * scale }}
              >
                <div
                  ref={inner}
                  className="@container origin-top-left"
                  style={{ width: devW, transform: `scale(${scale})` }}
                  onClickCapture={(e) => {
                    const a = (e.target as HTMLElement).closest("a");
                    if (a) e.preventDefault();
                  }}
                  onSubmitCapture={(e) => e.preventDefault()}
                >
                  {blocks.length === 0 ? (
                    <div className="grid min-h-[70vh] place-items-center p-10 text-center">
                      <div className={cx("rounded-[24px] border-2 border-dashed p-12", dropIndex !== null ? "border-iris bg-iris-soft/40" : "border-line-2")}>
                        <MousePointer2 size={34} className="mx-auto text-iris" />
                        <p className="mt-3 text-[1.3rem] font-semibold">Halaman masih kosong</p>
                        <p className="mt-1 text-ink-2">Seret widget dari kiri ke sini, atau klik salah satu widget.</p>
                        <button className="btn btn-primary mt-5" onClick={() => insert("hero", 0)}>
                          <Plus size={17} /> Mulai dengan Sampul
                        </button>
                      </div>
                    </div>
                  ) : (
                    <SiteRenderer shop={previewShop} blocks={blocks} products={products} preview renderBlock={renderBlock} />
                  )}
                </div>
              </div>
              {drag && (
                <p className="mt-3 text-center text-[0.86rem] font-semibold text-iris-deep">
                  Lepaskan di tempat garis ungu. Dekatkan ke tepi atas/bawah untuk menggulir.
                </p>
              )}
            </div>
          </main>
        </div>

        <DragOverlay dropAnimation={null}>
          {drag && (
            <div className="flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[0.92rem] font-semibold text-white shadow-[var(--shadow-3)]">
              {(() => {
                const t = drag.kind === "new" ? drag.type : blocks.find((b) => b.id === drag.id)?.type ?? "text";
                const I = ICONS[t];
                return (
                  <>
                    <I size={16} /> {BLOCK_DEFS[t].label}
                  </>
                );
              })()}
            </div>
          )}
        </DragOverlay>

        {/* HP & tablet: bilah bawah + laci */}
        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white/95 px-2 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                setSheet(true);
              }}
              className={cx("flex flex-1 flex-col items-center gap-0.5 rounded-[10px] py-1.5 text-[0.74rem] font-semibold", sheet && tab === t.key ? "text-iris" : "text-ink-2")}
            >
              <t.icon size={20} />
              {t.label}
            </button>
          ))}
        </nav>
        {sheet && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-ink/30" onClick={() => setSheet(false)} />
            <div className="absolute inset-x-0 bottom-0 flex h-[min(72dvh,640px)] flex-col overflow-hidden rounded-t-[22px] bg-white shadow-[var(--shadow-3)]">
              <div className="flex items-center justify-between border-b border-line px-4 py-2">
                <span className="mx-auto h-1.5 w-10 rounded-full bg-line-2" />
                <button className="btn btn-ghost btn-sm btn-icon absolute right-2" onClick={() => setSheet(false)} aria-label="Tutup">
                  <X size={18} />
                </button>
              </div>
              {sidebar}
            </div>
          </div>
        )}
      </DndContext>

      <PublishModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        slug={slug}
        published={published}
        onDone={async (pub, s) => {
          await saveNow(blocks, theme);
          const r = await publishSite(pub, s);
          if (!r.ok) return r.error;
          setSlug(r.slug);
          setPublished(pub);
          setPublishOpen(false);
          toast(pub ? "Website terbit! Bagikan link-nya ke pembeli." : "Website disembunyikan");
          return null;
        }}
      />
      <ProfileAi
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        onApply={(c) => {
          commit((x) => {
            let hero = false;
            let about = false;
            const next = x.map((b) => {
              if (b.type === "hero" && !hero) {
                hero = true;
                return { ...b, props: { ...b.props, eyebrow: c.eyebrow, title: c.title, subtitle: c.subtitle } };
              }
              if (b.type === "about" && !about) {
                about = true;
                return { ...b, props: { ...b.props, title: c.about_title, body: c.about_body } };
              }
              return b;
            });
            if (!hero) next.unshift(makeBlock("hero", { eyebrow: c.eyebrow, title: c.title, subtitle: c.subtitle }));
            if (!about) next.splice(1, 0, makeBlock("about", { title: c.about_title, body: c.about_body }));
            return next;
          });
          setAiOpen(false);
          toast("Teks dari AI dipasang. Kamu tetap bisa mengeditnya.");
        }}
      />
      {confirmNode}
    </div>
  );
}

const TABS: { key: Tab; label: string; icon: LucideIcon }[] = [
  { key: "tambah", label: "Widget", icon: Plus },
  { key: "susunan", label: "Susunan", icon: Layers },
  { key: "ubah", label: "Ubah isi", icon: PenLine },
  { key: "tema", label: "Tema", icon: Palette },
];

/* ================= Blok di kanvas ================= */

function CanvasBlock({
  block,
  index,
  total,
  selected,
  dimmed,
  dropBefore,
  dropAfter,
  scale,
  onSelect,
  onEdit,
  onUp,
  onDown,
  onCopy,
  onDelete,
  children,
}: {
  block: Block;
  index: number;
  total: number;
  selected: boolean;
  dimmed: boolean;
  dropBefore: boolean;
  dropAfter: boolean;
  scale: number;
  onSelect: () => void;
  onEdit: () => void;
  onUp: () => void;
  onDown: () => void;
  onCopy: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef } = useDraggable({ id: `blk:${block.id}` });
  const fixed = block.type === "navbar";
  const minIndex = 1;
  const def = BLOCK_DEFS[block.type];
  const Icon = ICONS[block.type];
  const color = GROUP_COLOR[def.group];
  const inv = 1 / scale;
  const btn = "grid h-8 w-8 place-items-center rounded-full hover:bg-white/15 disabled:opacity-35";
  return (
    <div
      data-block-id={block.id}
      onClick={onSelect}
      className={cx("group/blk relative transition-opacity", dimmed && "opacity-40")}
      style={{ boxShadow: selected ? `inset 0 0 0 ${3 * inv}px ${color}` : undefined }}
    >
      {dropBefore && <DropLine top scale={scale} />}
      {dropAfter && <DropLine scale={scale} />}
      {!selected && <div className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity group-hover/blk:opacity-100" style={{ boxShadow: `inset 0 0 0 ${2 * inv}px ${color}99` }} />}
      {children}
      <div
        className={cx(
          "absolute top-2 left-2 z-20 flex origin-top-left items-center gap-0.5 rounded-full p-1 text-white shadow-[var(--shadow-3)] transition-opacity",
          selected ? "opacity-100" : "pointer-events-none opacity-0 group-hover/blk:pointer-events-auto group-hover/blk:opacity-100"
        )}
        style={{ transform: `scale(${inv})`, background: color }}
        onClick={(e) => e.stopPropagation()}
      >
        {!fixed && (
          <button {...listeners} {...attributes} className={cx(btn, "cursor-grab touch-none active:cursor-grabbing")} aria-label="Seret untuk memindah" title="Seret untuk memindah">
            <GripVertical size={16} />
          </button>
        )}
        <span className="flex items-center gap-1.5 pr-2 text-[0.84rem] font-semibold">
          <Icon size={14} /> {def.label}
        </span>
        <button onClick={onEdit} className={btn} aria-label="Ubah isi" title="Ubah isi">
          <PenLine size={15} />
        </button>
        {!fixed && (
          <>
            <button onClick={onUp} disabled={index <= minIndex} className={btn} aria-label="Naikkan" title="Naikkan">
              <ArrowUp size={15} />
            </button>
            <button onClick={onDown} disabled={index === total - 1} className={btn} aria-label="Turunkan" title="Turunkan">
              <ArrowDown size={15} />
            </button>
            <button onClick={onCopy} className={btn} aria-label="Gandakan" title="Gandakan">
              <Copy size={14} />
            </button>
            <button onClick={onDelete} className={cx(btn, "hover:!bg-[#B4372E]")} aria-label="Hapus widget" title="Hapus">
              <Trash2 size={14} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function DropLine({ top, scale }: { top?: boolean; scale: number }) {
  const h = 6 / scale;
  return (
    <div className="pointer-events-none absolute inset-x-0 z-30 flex items-center" style={{ [top ? "top" : "bottom"]: -h / 2, height: h }}>
      <div className="h-full w-full rounded-full bg-iris shadow-[0_0_0_3px_rgba(91,75,181,.25)]" />
    </div>
  );
}

/* ================= Sidebar ================= */

function Sidebar({
  tab,
  setTab,
  blocks,
  selected,
  focusField,
  theme,
  onTheme,
  onAdd,
  onSelect,
  onReorder,
  onCopy,
  onDelete,
  onProp,
  onAi,
  shop,
  products,
}: {
  shop: SiteShop;
  products: SiteProduct[];
  tab: Tab;
  setTab: (t: Tab) => void;
  blocks: Block[];
  selected: Block | null;
  focusField: string | null;
  theme: ThemeId;
  onTheme: (t: ThemeId) => void;
  onAdd: (t: BlockType) => void;
  onSelect: (id: string) => void;
  onReorder: (from: number, to: number) => void;
  onCopy: (id: string) => void;
  onDelete: (id: string) => void;
  onProp: (blockId: string, key: string, value: string) => void;
  onAi: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="hidden grid-cols-4 gap-1 border-b border-line p-2 lg:grid" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cx("flex flex-col items-center gap-1 rounded-[10px] py-2 text-[0.76rem] font-semibold transition-colors", tab === t.key ? "bg-iris-soft text-iris-deep" : "text-ink-2 hover:bg-paper-2")}
          >
            <t.icon size={18} />
            {t.label}
          </button>
        ))}
      </div>
      <div className="scroll-soft min-h-0 flex-1 overflow-y-auto p-4">
        {tab === "tambah" && (
          <>
            <p className="mb-3 text-[0.88rem] text-ink-2">
              <b>Seret</b> widget ke halaman di kanan, atau <b>klik</b> untuk menambah di bawah widget yang dipilih.
            </p>
            {BLOCK_GROUPS.map((g) => (
              <div key={g} className="mb-4">
                <p className="mb-2 flex items-center gap-2 text-[0.76rem] font-bold tracking-[0.14em] uppercase" style={{ color: GROUP_COLOR[g] }}>
                  <span className="h-1.5 w-4 rounded-full" style={{ background: GROUP_COLOR[g] }} />
                  {g}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {BLOCK_ORDER.filter((t) => BLOCK_DEFS[t].group === g).map((t) => (
                    <WidgetCard key={t} type={t} onAdd={() => onAdd(t)} />
                  ))}
                </div>
              </div>
            ))}
          </>
        )}
        {tab === "susunan" && <Layers2 blocks={blocks} selectedId={selected?.id ?? null} onSelect={onSelect} onReorder={onReorder} onCopy={onCopy} onDelete={onDelete} />}
        {tab === "ubah" && <Inspector block={selected} blocks={blocks} shop={shop} products={products} focusField={focusField} onProp={onProp} onAi={onAi} onGoAdd={() => setTab("tambah")} />}
        {tab === "tema" && (
          <div className="grid gap-3">
            <p className="text-[0.88rem] text-ink-2">Tema mengubah warna dan jenis huruf seluruh website.</p>
            {(Object.keys(THEMES) as ThemeId[]).map((id) => {
              const t = THEMES[id];
              return (
                <button
                  key={id}
                  onClick={() => onTheme(id)}
                  className={cx("flex items-center gap-3 rounded-[16px] border-2 p-3 text-left transition-colors", theme === id ? "border-iris bg-iris-soft/40" : "border-line hover:border-line-2")}
                >
                  <span className="flex shrink-0 overflow-hidden rounded-[10px] shadow-inner">
                    {t.swatch.map((c) => (
                      <span key={c} className="h-11 w-5" style={{ background: c }} />
                    ))}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{t.name}</span>
                    <span className="block text-[0.82rem] text-ink-3">{t.desc}</span>
                  </span>
                  {theme === id && <Check size={18} className="ml-auto shrink-0 text-iris" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function WidgetCard({ type, onAdd }: { type: BlockType; onAdd: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `new:${type}` });
  const def = BLOCK_DEFS[type];
  const Icon = ICONS[type];
  const color = GROUP_COLOR[def.group];
  return (
    <button
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onAdd}
      title={def.desc}
      className={cx(
        "group flex touch-none flex-col items-start gap-2 rounded-[14px] border border-line bg-white p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-2)]",
        isDragging && "opacity-40"
      )}
    >
      <span className="grid h-9 w-9 place-items-center rounded-[10px] text-white" style={{ background: color }}>
        <Icon size={17} />
      </span>
      <span className="text-[0.88rem] leading-tight font-semibold">{def.label}</span>
      <span className="line-clamp-2 text-[0.74rem] leading-snug text-ink-3">{def.desc}</span>
    </button>
  );
}

function Layers2({
  blocks,
  selectedId,
  onSelect,
  onReorder,
  onCopy,
  onDelete,
}: {
  blocks: Block[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onReorder: (from: number, to: number) => void;
  onCopy: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  if (!blocks.length) return <p className="text-[0.9rem] text-ink-2">Belum ada widget. Tambahkan dari tab Widget.</p>;
  return (
    <>
      <p className="mb-3 text-[0.88rem] text-ink-2">Urutan dari atas ke bawah. Seret pegangan ⋮⋮ untuk memindah.</p>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={(e) => {
          if (!e.over || e.active.id === e.over.id) return;
          const from = blocks.findIndex((b) => b.id === e.active.id);
          const to = blocks.findIndex((b) => b.id === e.over!.id);
          if (from >= 0 && to >= 0) onReorder(from, to);
        }}
      >
        <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
          <ol className="grid gap-1.5">
            {blocks.map((b, i) => (
              <LayerRow key={b.id} block={b} n={i + 1} selected={selectedId === b.id} onSelect={() => onSelect(b.id)} onCopy={() => onCopy(b.id)} onDelete={() => onDelete(b.id)} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </>
  );
}

function LayerRow({ block, n, selected, onSelect, onCopy, onDelete }: { block: Block; n: number; selected: boolean; onSelect: () => void; onCopy: () => void; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const def = BLOCK_DEFS[block.type];
  const Icon = ICONS[block.type];
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cx(
        "flex items-center gap-1.5 rounded-[12px] border bg-white py-1.5 pr-1 pl-1 transition-colors",
        selected ? "border-iris bg-iris-soft/40" : "border-line",
        isDragging && "relative z-10 shadow-[var(--shadow-3)]"
      )}
    >
      <button {...listeners} {...attributes} className="grid h-9 w-7 cursor-grab touch-none place-items-center rounded-[8px] text-ink-3 hover:bg-paper-2 active:cursor-grabbing" aria-label={`Seret ${def.label}`}>
        <GripVertical size={16} />
      </button>
      <button onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] text-white" style={{ background: GROUP_COLOR[def.group] }}>
          <Icon size={15} />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[0.9rem] font-semibold">
            {n}. {def.label}
          </span>
          <span className="block truncate text-[0.76rem] text-ink-3">{snippet(block) || def.desc}</span>
        </span>
      </button>
      <button onClick={onCopy} className="grid h-8 w-8 place-items-center rounded-[8px] text-ink-3 hover:bg-paper-2" aria-label="Gandakan" title="Gandakan">
        <Copy size={14} />
      </button>
      <button onClick={onDelete} className="grid h-8 w-8 place-items-center rounded-[8px] text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label="Hapus" title="Hapus">
        <Trash2 size={14} />
      </button>
    </li>
  );
}

function Inspector({
  block,
  blocks,
  shop,
  products,
  focusField,
  onProp,
  onAi,
  onGoAdd,
}: {
  block: Block | null;
  blocks: Block[];
  shop: SiteShop;
  products: SiteProduct[];
  focusField: string | null;
  onProp: (id: string, k: string, v: string) => void;
  onAi: () => void;
  onGoAdd: () => void;
}) {
  if (!block)
    return (
      <div className="grid place-items-center gap-3 py-10 text-center text-ink-2">
        <MousePointer2 size={28} className="text-iris" />
        <p>
          Klik salah satu widget di halaman untuk mengubah isinya.
          <br />
          <span className="text-[0.88rem] text-ink-3">Kamu juga bisa langsung mengetik di atas teksnya.</span>
        </p>
        <button className="btn btn-soft btn-sm" onClick={onGoAdd}>
          <Plus size={15} /> Tambah widget
        </button>
      </div>
    );
  const def = BLOCK_DEFS[block.type];
  const Icon = ICONS[block.type];
  const reveal = (k: string) => {
    const el = document.querySelector<HTMLElement>(`[data-edit-field="${block.id}:${k}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.animate([{ backgroundColor: "rgba(91,75,181,.22)" }, { backgroundColor: "transparent" }], { duration: 900 });
  };
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] text-white" style={{ background: GROUP_COLOR[def.group] }}>
          <Icon size={18} />
        </span>
        <div>
          <p className="font-semibold">{def.label}</p>
          <p className="text-[0.82rem] text-ink-3">{def.desc}</p>
        </div>
      </div>
      <p className="rounded-[12px] bg-paper-2 px-3 py-2 text-[0.82rem] text-ink-2">Ubah di sini atau ketik langsung di halaman. Keduanya selalu sama.</p>
      {(block.type === "hero" || block.type === "about") && (
        <button className="btn btn-cool btn-sm" onClick={onAi}>
          <Sparkles size={15} /> Tulis sampul & cerita dengan AI
        </button>
      )}
      {def.fields.map((f) => {
        const id = `${block.id}:${f.key}`;
        const active = focusField === id;
        const v = block.props[f.key] ?? "";
        if (f.kind === "json")
          return (
            <div key={f.key} className="block">
              <span className="field-label">{f.label}</span>
              {block.type === "navbar" ? (
                <NavEditor value={v} blocks={blocks} onChange={(x) => onProp(block.id, f.key, x)} />
              ) : block.type === "contact" ? (
                <LinksEditor value={v} shop={shop} onChange={(x) => onProp(block.id, f.key, x)} />
              ) : (
                <CardsEditor value={v} products={products} onChange={(x) => onProp(block.id, f.key, x)} />
              )}
            </div>
          );
        if (f.kind === "link")
          return (
            <div key={f.key} className="block">
              <span className="field-label">{f.label}</span>
              <LinkPicker value={v} blocks={blocks} self={block.id} label={f.label} onChange={(x) => onProp(block.id, f.key, x)} />
              {f.hint && <span className="field-hint block">{f.hint}</span>}
            </div>
          );
        return (
          <label key={f.key} className="block">
            <span className={cx("field-label", active && "!text-iris")}>{f.label}</span>
            {f.kind === "select" ? (
              <select className="input" value={v} onChange={(e) => onProp(block.id, f.key, e.target.value)}>
                {f.options?.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : f.kind === "textarea" ? (
              <textarea
                className={cx("input min-h-[96px]", active && "!border-iris")}
                value={v}
                maxLength={600}
                onFocus={() => reveal(f.key)}
                onChange={(e) => onProp(block.id, f.key, e.target.value)}
              />
            ) : (
              <input className={cx("input", active && "!border-iris")} value={v} maxLength={140} onFocus={() => reveal(f.key)} onChange={(e) => onProp(block.id, f.key, e.target.value.replace(/\n/g, " "))} />
            )}
            {f.hint && <span className="field-hint block">{f.hint}</span>}
          </label>
        );
      })}
      {block.type === "gallery" && <p className="text-[0.84rem] text-ink-3">Foto diambil otomatis dari menu Produk (yang ditampilkan).</p>}
      {block.type === "order" && <p className="text-[0.84rem] text-ink-3">Pesanan dari formulir ini otomatis masuk ke menu Pesanan.</p>}
    </div>
  );
}

/* ================= Terbitkan ================= */

function PublishModal({ open, onClose, slug: initialSlug, published, onDone }: { open: boolean; onClose: () => void; slug: string; published: boolean; onDone: (pub: boolean, slug: string) => Promise<string | null> }) {
  const [slug, setSlug] = useState(initialSlug);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [origin, setOrigin] = useState("");
  const router = useRouter();
  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => {
    if (open) {
      setSlug(initialSlug);
      setErr("");
    }
  }, [open, initialSlug]);
  const go = async (pub: boolean) => {
    setBusy(true);
    const e = await onDone(pub, slug);
    setBusy(false);
    if (e) setErr(e);
    else router.refresh();
  };
  return (
    <Modal open={open} onClose={onClose} title={published ? "Website sudah terbit" : "Terbitkan website"} desc="Pilih alamat website tokomu, lalu bagikan link-nya ke pembeli.">
      <div className="grid gap-4">
        <Field label="Alamat website" hint="Huruf kecil, angka, dan tanda minus.">
          <div className="flex items-center overflow-hidden rounded-[14px] border-[1.5px] border-line bg-white focus-within:border-iris">
            <span className="pl-3.5 text-[0.9rem] whitespace-nowrap text-ink-3">{origin.replace(/^https?:\/\//, "")}/s/</span>
            <input className="min-h-[46px] w-full bg-transparent pr-3 font-semibold outline-none" value={slug} maxLength={40} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} aria-label="Alamat website" />
          </div>
        </Field>
        {err && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          {published && (
            <button className="btn btn-ghost" disabled={busy} onClick={() => go(false)}>
              Sembunyikan website
            </button>
          )}
          <button className="btn btn-primary" disabled={busy || slug.length < 3} onClick={() => go(true)}>
            {busy ? <YarnLoader /> : <Globe size={17} />} {published ? "Simpan & tetap terbit" : "Terbitkan sekarang"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ================= AI penulis profil ================= */

type ProfileCopy = Awaited<ReturnType<typeof aiWriteProfile>>["data"];

function ProfileAi({ open, onClose, onApply }: { open: boolean; onClose: () => void; onApply: (c: ProfileCopy) => void }) {
  const [a, setA] = useState({ since: "", special: "", buyers: "", tone: "hangat" });
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Awaited<ReturnType<typeof aiWriteProfile>> | null>(null);
  const [err, setErr] = useState("");
  return (
    <Modal open={open} onClose={onClose} title="Tulis profil toko dengan AI" desc="Jawab pertanyaan singkat ini. AI menuliskan teks sampul dan cerita toko, lalu kamu bisa mengeditnya.">
      <div className="grid gap-4">
        <Field label="Sejak kapan mulai berkarya?">
          <input className="input" value={a.since} onChange={(e) => setA({ ...a, since: e.target.value })} placeholder="2019, waktu hamil anak pertama" maxLength={60} />
        </Field>
        <Field label="Apa yang spesial dari karyamu?">
          <textarea className="input" rows={2} value={a.special} onChange={(e) => setA({ ...a, special: e.target.value })} placeholder="Motif khas daerah, bahan alami yang aman untuk anak" maxLength={300} />
        </Field>
        <Field label="Siapa yang biasanya membeli?">
          <input className="input" value={a.buyers} onChange={(e) => setA({ ...a, buyers: e.target.value })} placeholder="Kado ulang tahun anak, suvenir acara" maxLength={200} />
        </Field>
        <Field label="Gaya bahasa">
          <select className="input" value={a.tone} onChange={(e) => setA({ ...a, tone: e.target.value })}>
            <option value="hangat">Hangat & bersahabat</option>
            <option value="ceria">Ceria & santai</option>
            <option value="elegan">Elegan & tenang</option>
          </select>
        </Field>
      </div>
      {res && (
        <div className="mt-5 rounded-[18px] border border-line bg-paper-2/50 p-5">
          <AiSource source={res.source} note={res.note} />
          <p className="mt-3 text-[0.9rem] font-semibold text-ink-2">{res.data.eyebrow}</p>
          <p className="mt-1 font-display text-[1.4rem] leading-tight">{res.data.title}</p>
          <p className="mt-2 text-ink-2">{res.data.subtitle}</p>
          <div className="my-4 h-px bg-line" />
          <p className="font-semibold">{res.data.about_title}</p>
          <p className="mt-1 text-ink-2">{res.data.about_body}</p>
        </div>
      )}
      {err && <p className="mt-4 rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          className="btn btn-cool"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setErr("");
            try {
              setRes(await aiWriteProfile(a));
            } catch {
              setErr("Asisten sedang tidak bisa dihubungi. Coba lagi sebentar.");
            }
            setBusy(false);
          }}
        >
          {busy ? <YarnLoader /> : <Sparkles size={17} />} {res ? "Tulis ulang" : "Tulis"}
        </button>
        {res && (
          <button className="btn btn-primary" onClick={() => onApply(res.data)}>
            Pakai teks ini
          </button>
        )}
      </div>
    </Modal>
  );
}
