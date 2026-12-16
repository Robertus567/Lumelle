"use client";
import { useT, LangToggle } from "@/components/common/Lang";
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
  Files,
  FileText,
  Home as HomeIcon,
  ChevronRight,
  Pencil,
  type LucideIcon,
} from "lucide-react";
import { bt } from "@/lib/blocks-en";
import type { Pair } from "@/lib/i18n";
import { BLOCK_DEFS, BLOCK_GROUPS, BLOCK_ORDER, THEMES, MAX_PAGES, RESERVED_PATHS, makeBlock, newPage, newId, readJson, siteMap, toPath, type Block, type BlockType, type NavItem, type SiteDoc, type SitePage, type ThemeId } from "@/lib/blocks";
import { saveSite, publishSite } from "@/lib/actions/studio";
import { aiWriteProfile } from "@/lib/actions/ai";
import { SiteRenderer, type SiteShop, type SiteProduct } from "@/components/site/SiteRenderer";
import { EditScope } from "@/components/site/Editable";
import { NavEditor, LinksEditor, CardsEditor, LinkPicker, ReviewsEditor, FaqEditor, ProductPicks, cardFromProduct } from "./ListEditors";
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
  desktop: { w: 1280, label: ["Laptop", "Laptop"] as Pair, icon: Monitor },
  tablet: { w: 820, label: ["Tablet", "Tablet"] as Pair, icon: Tablet },
  hp: { w: 390, label: ["HP", "Phone"] as Pair, icon: Smartphone },
} as const;
type Device = keyof typeof DEVICES;
type Tab = "tambah" | "susunan" | "ubah" | "tema";

const snippet = (b: Block) => {
  const v = b.props.title || b.props.text || b.props.eyebrow || b.props.n1 || "";
  return v.length > 34 ? v.slice(0, 34) + "…" : v;
};

/** Gulir kanvas editor saja (bukan bingkai pratinjau) supaya widget paling atas tidak terpotong. */
function scrollCanvas(el: Element | null, block: ScrollLogicalPosition = "center") {
  const sc = el?.closest<HTMLElement>("[data-canvas-scroller]");
  if (!el || !sc) return;
  const r = el.getBoundingClientRect();
  const s = sc.getBoundingClientRect();
  const off = block === "start" ? r.top - s.top - 16 : r.top - s.top - s.height / 2 + Math.min(r.height, s.height) / 2;
  sc.scrollTo({ top: Math.max(0, sc.scrollTop + off), behavior: "smooth" });
}

export function SiteEditor(props: { shop: SiteShop; published: boolean; canPublish: boolean; initialDoc: SiteDoc; products: SiteProduct[] }) {
  return (
    <ToastProvider>
      <EditorInner {...props} />
    </ToastProvider>
  );
}

function EditorInner({ shop, published: initialPublished, canPublish, initialDoc, products }: { shop: SiteShop; published: boolean; canPublish: boolean; initialDoc: SiteDoc; products: SiteProduct[] }) {
  const t = useT();
  const [doc, setDoc] = useState<SiteDoc>(initialDoc);
  const docRef = useRef(doc);
  docRef.current = doc;
  /** null = daftar halaman */
  const [pageId, setPageId] = useState<string | null>(null);
  const [blocks, setBlocks] = useState<Block[]>(() => [initialDoc.nav, ...initialDoc.pages[0].blocks]);
  const page = pageId ? (doc.pages.find((p) => p.id === pageId) ?? null) : null;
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
    async (d: SiteDoc, t: ThemeId) => {
      setSave("saving");
      const r = await saveSite(d, t);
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
    const tm = setTimeout(() => void saveNow(doc, theme), 1200);
    return () => clearTimeout(tm);
  }, [doc, theme, saveNow]);

  /* ---------- Halaman yang sedang diedit -> dokumen ---------- */
  useEffect(() => {
    if (!pageId) return;
    const nav = blocks.find((b) => b.type === "navbar");
    const body = blocks.filter((b) => b.type !== "navbar");
    setDoc((d) => {
      const pg = d.pages.find((p) => p.id === pageId);
      if (!pg) return d;
      const same = pg.blocks.length === body.length && pg.blocks.every((b, i) => b === body[i]) && (!nav || nav === d.nav);
      if (same) return d;
      return { nav: nav ?? d.nav, pages: d.pages.map((p) => (p.id === pageId ? { ...p, blocks: body } : p)) };
    });
  }, [blocks, pageId]);

  const openPage = (id: string) => {
    const d = docRef.current;
    const pg = d.pages.find((p) => p.id === id);
    if (!pg) return;
    past.current = [];
    future.current = [];
    lastTextKey.current = null;
    setBlocks([d.nav, ...pg.blocks]);
    setPageId(id);
    setSelected(null);
    setTab("tambah");
    requestAnimationFrame(() => scroller.current?.scrollTo({ top: 0 }));
    play("toggle");
  };
  const closePage = () => {
    setPageId(null);
    setSelected(null);
    setSheet(false);
  };

  /* ---------- Kelola halaman ---------- */
  const [pageModal, setPageModal] = useState<{ open: boolean; page: SitePage | null }>({ open: false, page: null });
  const savePageInfo = (info: { name: string; path: string; desc: string }, addToNav: boolean) => {
    const editing = pageModal.page;
    if (editing) {
      setDoc((d) => ({ ...d, pages: d.pages.map((p) => (p.id === editing.id ? { ...p, ...info, path: d.pages[0].id === p.id ? "" : info.path } : p)) }));
      toast(t("Info halaman disimpan", "Page info saved"));
    } else {
      const pg = newPage(info.name, info.path, info.desc, t.lang);
      setDoc((d) => {
        const items = readJson<NavItem>(d.nav.props.items);
        const nav = addToNav && items.length < 8 ? { ...d.nav, props: { ...d.nav.props, items: JSON.stringify([...items, { id: newId(), l: info.name.slice(0, 30), t: `p:${pg.id}` }]) } } : d.nav;
        return { nav, pages: [...d.pages, pg] };
      });
      toast(t("Halaman dibuat", "Page created"));
      play("success");
    }
    setPageModal({ open: false, page: null });
  };
  const deletePage = async (pg: SitePage) => {
    if (!(await ask(t(`Hapus halaman "${pg.name}" beserta ${pg.blocks.length} widget di dalamnya? Menu dan tombol yang menuju halaman ini ikut dilepas.`, `Delete the page "${pg.name}" with its ${pg.blocks.length} widget(s)? Menus and buttons pointing to this page will be removed too.`), t("Hapus halaman", "Delete page")))) return;
    setDoc((d) => {
      const gone = new Set([`p:${pg.id}`, ...pg.blocks.map((b) => `b:${b.id}`)]);
      const items = readJson<NavItem>(d.nav.props.items).filter((x) => !gone.has(x.t));
      return { nav: { ...d.nav, props: { ...d.nav.props, items: JSON.stringify(items) } }, pages: d.pages.filter((p) => p.id !== pg.id) };
    });
    toast(t("Halaman dihapus", "Page deleted"));
  };
  const movePage = (id: string, dir: number) =>
    setDoc((d) => {
      const i = d.pages.findIndex((p) => p.id === id);
      const j = i + dir;
      if (i < 1 || j < 1 || j >= d.pages.length) return d;
      return { ...d, pages: arrayMove(d.pages, i, j) };
    });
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
      const el = e.target as HTMLElement;
      const typing = el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveNow(docRef.current, theme).then((ok) => ok && toast(t("Tersimpan", "Saved")));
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
  }, [theme, saveNow, undo, redo, toast]);

  /* ---------- Operasi blok ---------- */
  const scrollToBlock = (id: string) => requestAnimationFrame(() => scrollCanvas(document.querySelector(`[data-block-id="${id}"]`), "start"));

  const insert = (type: BlockType, at?: number) => {
    const b = makeBlock(type, undefined, t.lang);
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
    if (!(await ask(t(`Hapus widget "${BLOCK_DEFS[b.type].label}" dari halaman? Kamu masih bisa mengurungkannya dengan tombol Urungkan.`, `Remove the "${bt(BLOCK_DEFS[b.type].label, "en")}" widget from the page? You can still undo it with the Undo button.`)))) return;
    commit((x) => x.filter((y) => y.id !== id));
    if (selected === id) setSelected(null);
  };
  const setProp = useCallback(
    (blockId: string, key: string, value: string) =>
      commit(
        (x) =>
          x.map((b) => {
            if (b.id !== blockId) return b;
            // teks di dalam daftar (ulasan, tanya jawab) yang diketik langsung di kanvas: "items#<id>#q"
            const [list, itemId, field] = key.split("#");
            if (itemId && field) {
              const arr = readJson<Record<string, string>>(b.props[list]).map((it) => (it.id === itemId ? { ...it, [field]: value } : it));
              return { ...b, props: { ...b.props, [list]: JSON.stringify(arr) } };
            }
            return { ...b, props: { ...b.props, [key]: value } };
          }),
        `${blockId}:${key}`
      ),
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
  const map = useMemo(() => siteMap(doc), [doc]);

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
      onTheme={(th) => {
        setTheme(th);
        play("toggle");
      }}
      onAdd={(ty) => {
        insert(ty);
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
      pages={doc.pages}
      pageId={pageId}
      onCopyFrom={(src) => {
        const b = makeBlock(src.type, src.props);
        commit((x) => {
          const si = selected ? x.findIndex((y) => y.id === selected) : -1;
          const i = si >= 0 ? si + 1 : x.length;
          return [...x.slice(0, i), b, ...x.slice(i)];
        });
        setSelected(b.id);
        setSheet(false);
        play("success");
        scrollToBlock(b.id);
      }}
    />
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-paper text-ink">
      {/* Bilah atas */}
      <header className="relative z-30 flex h-[60px] shrink-0 items-center gap-2 border-b border-line bg-white/90 px-2.5 backdrop-blur sm:gap-3 sm:px-4">
        <Link href="/studio/website" className="btn btn-ghost btn-sm !px-2.5" title={t("Kembali ke studio", "Back to studio")}>
          <ArrowLeft size={18} /> <span className="hidden md:inline">{t("Studio", "Studio")}</span>
        </Link>
        <div className="hidden min-w-0 items-center gap-2.5 lg:flex">
          <Logo size={28} withText={false} />
          <div className="min-w-0">
            <p className="truncate text-[0.95rem] leading-tight font-semibold">{shop.name}</p>
            <p className="text-[0.76rem] leading-tight text-ink-3">{t("Editor website", "Website editor")}</p>
          </div>
        </div>
        <div className="flex min-w-0 items-center gap-1">
          <button className={cx("btn btn-sm !px-2.5", page ? "btn-ghost" : "btn-soft")} onClick={closePage} title={t("Daftar halaman", "Page list")}>
            <Files size={16} /> <span className="hidden sm:inline">{t("Halaman", "Pages")}</span>
          </button>
          {page && (
            <>
              <ChevronRight size={15} className="shrink-0 text-ink-3" />
              <select
                className="input !min-h-[36px] w-[130px] min-w-0 !py-1 text-[0.88rem] font-semibold sm:w-[170px]"
                value={page.id}
                aria-label={t("Pindah halaman", "Switch page")}
                onChange={(e) => openPage(e.target.value)}
              >
                {doc.pages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
        <div className={cx("mx-auto items-center rounded-[12px] border border-line bg-paper-2 p-1", page ? "flex" : "invisible flex")} role="radiogroup" aria-label={t("Ukuran layar", "Screen size")}>
          {(Object.keys(DEVICES) as Device[]).map((d) => {
            const D = DEVICES[d];
            return (
              <button
                key={d}
                role="radio"
                aria-checked={device === d}
                onClick={() => setDevice(d)}
                title={t(`Lihat sebagai ${D.label[0]}`, `View as ${D.label[1]}`)}
                className={cx("flex h-9 items-center gap-1.5 rounded-[9px] px-2.5 text-[0.86rem] font-semibold transition-colors", device === d ? "bg-ink text-white" : "text-ink-2 hover:text-ink")}
              >
                <D.icon size={16} /> <span className="hidden xl:inline">{t.p(D.label)}</span>
              </button>
            );
          })}
        </div>
        <div className={cx("items-center gap-1", page ? "flex" : "hidden")}>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={undo} disabled={!past.current.length} title={t("Urungkan (Ctrl+Z)", "Undo (Ctrl+Z)")} aria-label={t("Urungkan", "Undo")}>
            <Undo2 size={17} />
          </button>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={redo} disabled={!future.current.length} title={t("Ulangi (Ctrl+Y)", "Redo (Ctrl+Y)")} aria-label={t("Ulangi", "Redo")}>
            <Redo2 size={17} />
          </button>
        </div>
        <span className="hidden min-w-[104px] items-center gap-1.5 text-[0.84rem] font-semibold text-ink-2 lg:flex" aria-live="polite">
          {save === "saving" || save === "dirty" ? (
            <>
              <YarnLoader size={15} className="text-iris" />{t(" Menyimpan…", " Saving…")}
            </>
          ) : save === "saved" ? (
            <>
              <Check size={15} className="text-ok" />{t(" Tersimpan", " Saved")}
            </>
          ) : save === "error" ? (
            <>
              <CloudOff size={15} className="text-bad" />{t(" Gagal simpan", " Save failed")}
            </>
          ) : null}
        </span>
        <LangToggle compact className="hidden sm:grid" />
        <SoundToggle className="hidden lg:grid" />
        {published && (
          <a href={`/s/${slug}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm hidden lg:inline-flex">
            <ExternalLink size={16} />{t(" Lihat", " View")}
          </a>
        )}
        {canPublish ? (
          <button className={cx("btn btn-sm", published ? "btn-soft" : "btn-primary")} onClick={() => setPublishOpen(true)}>
            <Globe size={16} /> <span className="hidden sm:inline">{published ? t("Terbit", "Published") : t("Terbitkan", "Publish")}</span>
          </button>
        ) : (
          <Badge tone={published ? "teal" : "plain"}>{published ? t("Terbit", "Published") : t("Draf", "Draft")}</Badge>
        )}
      </header>

      {!page && (
        <PagesView
          pages={doc.pages}
          slug={slug}
          published={published}
          onOpen={openPage}
          onNew={() => setPageModal({ open: true, page: null })}
          onEdit={(p) => setPageModal({ open: true, page: p })}
          onDelete={deletePage}
          onMove={movePage}
        />
      )}
      <PageModal
        open={pageModal.open}
        page={pageModal.page}
        home={!!pageModal.page && pageModal.page.id === doc.pages[0].id}
        slug={slug}
        taken={doc.pages.filter((p) => p.id !== pageModal.page?.id).map((p) => p.path)}
        onClose={() => setPageModal({ open: false, page: null })}
        onSave={savePageInfo}
      />
      <div className={page ? "contents" : "hidden"}>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={stopDrag} autoScroll={false}>
        <div className="flex min-h-0 flex-1">
          {/* Sidebar (laptop) */}
          <aside className="hidden w-[320px] shrink-0 flex-col border-r border-line bg-white lg:flex">{sidebar}</aside>

          {/* Kanvas */}
          <main
            ref={scroller}
            data-canvas-scroller
            className="relative min-w-0 flex-1 overflow-x-hidden overflow-y-auto"
            style={{ backgroundColor: "#EEE9F1", backgroundImage: "radial-gradient(#d9d0e0 1px, transparent 1px)", backgroundSize: "18px 18px" }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelected(null);
            }}
          >
            <div className="mx-auto py-6 pb-28 lg:pb-10" style={{ width: devW * scale }}>
              <div
                className="overflow-clip rounded-[14px] bg-white shadow-[0_20px_50px_-20px_rgba(36,27,47,.35),0_0_0_1px_rgba(36,27,47,.08)]"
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
                        <p className="mt-3 text-[1.3rem] font-semibold">{t("Halaman masih kosong", "The page is still empty")}</p>
                        <p className="mt-1 text-ink-2">{t("Seret widget dari kiri ke sini, atau klik salah satu widget.", "Drag a widget here from the left, or click one of the widgets.")}</p>
                        <button className="btn btn-primary mt-5" onClick={() => insert("hero", 0)}>
                          <Plus size={17} />{t(" Mulai dengan Sampul", " Start with a Cover")}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <SiteRenderer lang={t.lang} shop={previewShop} blocks={blocks} products={products} preview renderBlock={renderBlock} map={map} pagePath={page?.path ?? ""} />
                  )}
                </div>
              </div>
              {drag && (
                <p className="mt-3 text-center text-[0.86rem] font-semibold text-iris-deep">
                  {t("Lepaskan di tempat garis ungu. Dekatkan ke tepi atas/bawah untuk menggulir.", "Drop it at the purple line. Move near the top/bottom edge to scroll.")}
                </p>
              )}
            </div>
          </main>
        </div>

        <DragOverlay dropAnimation={null}>
          {drag && (
            <div className="flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[0.92rem] font-semibold text-white shadow-[var(--shadow-3)]">
              {(() => {
                const ty = drag.kind === "new" ? drag.type : blocks.find((b) => b.id === drag.id)?.type ?? "text";
                const I = ICONS[ty];
                return (
                  <>
                    <I size={16} /> {bt(BLOCK_DEFS[ty].label, t.lang)}
                  </>
                );
              })()}
            </div>
          )}
        </DragOverlay>

        {/* HP & tablet: bilah bawah + laci */}
        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white/95 px-2 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
          {TABS.map((tb) => (
            <button
              key={tb.key}
              onClick={() => {
                setTab(tb.key);
                setSheet(true);
              }}
              className={cx("flex flex-1 flex-col items-center gap-0.5 rounded-[10px] py-1.5 text-[0.74rem] font-semibold", sheet && tab === tb.key ? "text-iris" : "text-ink-2")}
            >
              <tb.icon size={20} />
              {t.p(tb.label)}
            </button>
          ))}
        </nav>
        {sheet && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-ink/30" onClick={() => setSheet(false)} />
            <div className="absolute inset-x-0 bottom-0 flex h-[min(72dvh,640px)] flex-col overflow-hidden rounded-t-[22px] bg-white shadow-[var(--shadow-3)]">
              <div className="flex items-center justify-between border-b border-line px-4 py-2">
                <span className="mx-auto h-1.5 w-10 rounded-full bg-line-2" />
                <button className="btn btn-ghost btn-sm btn-icon absolute right-2" onClick={() => setSheet(false)} aria-label={t("Tutup", "Close")}>
                  <X size={18} />
                </button>
              </div>
              {sidebar}
            </div>
          </div>
        )}
      </DndContext>
      </div>

      <PublishModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        slug={slug}
        published={published}
        onDone={async (pub, s) => {
          await saveNow(docRef.current, theme);
          const r = await publishSite(pub, s);
          if (!r.ok) return r.error;
          setSlug(r.slug);
          setPublished(pub);
          setPublishOpen(false);
          toast(pub ? t("Website terbit! Bagikan link-nya ke pembeli.", "Website published! Share the link with buyers.") : t("Website disembunyikan", "Website hidden"));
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
            if (!hero) next.unshift(makeBlock("hero", { eyebrow: c.eyebrow, title: c.title, subtitle: c.subtitle }, t.lang));
            if (!about) next.splice(1, 0, makeBlock("about", { title: c.about_title, body: c.about_body }, t.lang));
            return next;
          });
          setAiOpen(false);
          toast(t("Teks dari AI dipasang. Kamu tetap bisa mengeditnya.", "AI text applied. You can still edit it."));
        }}
      />
      {confirmNode}
    </div>
  );
}

const TABS: { key: Tab; label: Pair; icon: LucideIcon }[] = [
  { key: "tambah", label: ["Widget", "Widgets"], icon: Plus },
  { key: "susunan", label: ["Susunan", "Layout"], icon: Layers },
  { key: "ubah", label: ["Ubah isi", "Edit content"], icon: PenLine },
  { key: "tema", label: ["Tema", "Theme"], icon: Palette },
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
  const t = useT();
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
          <button {...listeners} {...attributes} className={cx(btn, "cursor-grab touch-none active:cursor-grabbing")} aria-label={t("Seret untuk memindah", "Drag to move")} title={t("Seret untuk memindah", "Drag to move")}>
            <GripVertical size={16} />
          </button>
        )}
        <span className="flex items-center gap-1.5 pr-2 text-[0.84rem] font-semibold">
          <Icon size={14} /> {bt(def.label, t.lang)}
        </span>
        <button onClick={onEdit} className={btn} aria-label={t("Ubah isi", "Edit content")} title={t("Ubah isi", "Edit content")}>
          <PenLine size={15} />
        </button>
        {!fixed && (
          <>
            <button onClick={onUp} disabled={index <= minIndex} className={btn} aria-label={t("Naikkan", "Move up")} title={t("Naikkan", "Move up")}>
              <ArrowUp size={15} />
            </button>
            <button onClick={onDown} disabled={index === total - 1} className={btn} aria-label={t("Turunkan", "Move down")} title={t("Turunkan", "Move down")}>
              <ArrowDown size={15} />
            </button>
            <button onClick={onCopy} className={btn} aria-label={t("Gandakan", "Duplicate")} title={t("Gandakan", "Duplicate")}>
              <Copy size={14} />
            </button>
            <button onClick={onDelete} className={cx(btn, "hover:!bg-[#B4372E]")} aria-label={t("Hapus widget", "Delete widget")} title={t("Hapus", "Delete")}>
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
  pages,
  pageId,
  onCopyFrom,
}: {
  shop: SiteShop;
  products: SiteProduct[];
  pages: SitePage[];
  pageId: string | null;
  onCopyFrom: (b: Block) => void;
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
  const t = useT();
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="hidden grid-cols-4 gap-1 border-b border-line p-2 lg:grid" role="tablist">
        {TABS.map((tb) => (
          <button
            key={tb.key}
            role="tab"
            aria-selected={tab === tb.key}
            onClick={() => setTab(tb.key)}
            className={cx("flex flex-col items-center gap-1 rounded-[10px] py-2 text-[0.76rem] font-semibold transition-colors", tab === tb.key ? "bg-iris-soft text-iris-deep" : "text-ink-2 hover:bg-paper-2")}
          >
            <tb.icon size={18} />
            {t.p(tb.label)}
          </button>
        ))}
      </div>
      <div className="scroll-soft min-h-0 flex-1 overflow-y-auto p-4">
        {tab === "tambah" && (
          <>
            <p className="mb-3 text-[0.88rem] text-ink-2">
              <b>{t("Seret", "Drag")}</b>{t(" widget ke halaman di kanan, atau ", " a widget to the page on the right, or ")}<b>{t("klik", "click")}</b>{t(" untuk menambah di bawah widget yang dipilih.", " to add it below the selected widget.")}
            </p>
            {BLOCK_GROUPS.map((g) => (
              <div key={g} className="mb-4">
                <p className="mb-2 flex items-center gap-2 text-[0.76rem] font-bold tracking-[0.14em] uppercase" style={{ color: GROUP_COLOR[g] }}>
                  <span className="h-1.5 w-4 rounded-full" style={{ background: GROUP_COLOR[g] }} />
                  {bt(g, t.lang)}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {BLOCK_ORDER.filter((ty) => BLOCK_DEFS[ty].group === g).map((ty) => (
                    <WidgetCard key={ty} type={ty} onAdd={() => onAdd(ty)} />
                  ))}
                </div>
              </div>
            ))}
            <CopyFromPage pages={pages.filter((p) => p.id !== pageId)} onCopy={onCopyFrom} />
          </>
        )}
        {tab === "susunan" && <Layers2 blocks={blocks} selectedId={selected?.id ?? null} onSelect={onSelect} onReorder={onReorder} onCopy={onCopy} onDelete={onDelete} />}
        {tab === "ubah" && <Inspector block={selected} pages={pages} shop={shop} products={products} focusField={focusField} onProp={onProp} onAi={onAi} onGoAdd={() => setTab("tambah")} />}
        {tab === "tema" && (
          <div className="grid gap-3">
            <p className="text-[0.88rem] text-ink-2">{t("Tema mengubah warna dan jenis huruf seluruh website.", "The theme changes the colours and fonts of the whole website.")}</p>
            {(Object.keys(THEMES) as ThemeId[]).map((id) => {
              const th = THEMES[id];
              return (
                <button
                  key={id}
                  onClick={() => onTheme(id)}
                  className={cx("flex items-center gap-3 rounded-[16px] border-2 p-3 text-left transition-colors", theme === id ? "border-iris bg-iris-soft/40" : "border-line hover:border-line-2")}
                >
                  <span className="flex shrink-0 overflow-hidden rounded-[10px] shadow-inner">
                    {th.swatch.map((c) => (
                      <span key={c} className="h-11 w-5" style={{ background: c }} />
                    ))}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{bt(th.name, t.lang)}</span>
                    <span className="block text-[0.82rem] text-ink-3">{bt(th.desc, t.lang)}</span>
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

/** Salin widget (beserta isinya) dari halaman lain ke halaman yang sedang diubah. */
function CopyFromPage({ pages, onCopy }: { pages: SitePage[]; onCopy: (b: Block) => void }) {
  const t = useT();
  const [pick, setPick] = useState("");
  const all = pages.flatMap((p) => p.blocks.map((b) => ({ b, p })));
  if (!all.length) return null;
  const chosen = all.find((x) => x.b.id === pick);
  return (
    <div className="mt-2 rounded-[14px] border border-line bg-paper-2/60 p-3">
      <p className="text-[0.9rem] font-semibold">{t("Salin bagian dari halaman lain", "Copy a section from another page")}</p>
      <p className="mt-0.5 text-[0.82rem] text-ink-2">{t("Pakai widget yang sudah kamu isi di halaman lain, lengkap dengan isinya.", "Reuse a widget you've already filled in on another page, with all its content.")}</p>
      <select className="input mt-2 !min-h-[40px] w-full text-[0.9rem]" aria-label={t("Bagian yang disalin", "Section to copy")} value={pick} onChange={(e) => setPick(e.target.value)}>
        <option value="">{t("Pilih bagian…", "Choose a section…")}</option>
        {pages.map((p) =>
          p.blocks.length ? (
            <optgroup key={p.id} label={p.name}>
              {p.blocks.map((b) => (
                <option key={b.id} value={b.id}>
                  {bt(BLOCK_DEFS[b.type].label, t.lang)}
                  {b.props.title ? ` · ${b.props.title.slice(0, 26)}` : ""}
                </option>
              ))}
            </optgroup>
          ) : null
        )}
      </select>
      <button
        className="btn btn-soft btn-sm mt-2 w-full"
        disabled={!chosen}
        onClick={() => {
          if (chosen) onCopy(chosen.b);
          setPick("");
        }}
      >
        <Copy size={15} />{t(" Salin ke halaman ini", " Copy to this page")}
      </button>
    </div>
  );
}

function WidgetCard({ type, onAdd }: { type: BlockType; onAdd: () => void }) {
  const t = useT();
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
      title={bt(def.desc, t.lang)}
      className={cx(
        "group flex touch-none flex-col items-start gap-2 rounded-[14px] border border-line bg-white p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-2)]",
        isDragging && "opacity-40"
      )}
    >
      <span className="grid h-9 w-9 place-items-center rounded-[10px] text-white" style={{ background: color }}>
        <Icon size={17} />
      </span>
      <span className="text-[0.88rem] leading-tight font-semibold">{bt(def.label, t.lang)}</span>
      <span className="line-clamp-2 text-[0.74rem] leading-snug text-ink-3">{bt(def.desc, t.lang)}</span>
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
  const t = useT();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  if (!blocks.length) return <p className="text-[0.9rem] text-ink-2">{t("Belum ada widget. Tambahkan dari tab Widget.", "No widgets yet. Add some from the Widgets tab.")}</p>;
  return (
    <>
      <p className="mb-3 text-[0.88rem] text-ink-2">{t("Urutan dari atas ke bawah. Seret pegangan ⋮⋮ untuk memindah.", "Order from top to bottom. Drag the ⋮⋮ handle to move.")}</p>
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
  const t = useT();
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
      <button {...listeners} {...attributes} className="grid h-9 w-7 cursor-grab touch-none place-items-center rounded-[8px] text-ink-3 hover:bg-paper-2 active:cursor-grabbing" aria-label={t(`Seret ${def.label}`, `Drag ${bt(def.label, "en")}`)}>
        <GripVertical size={16} />
      </button>
      <button onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] text-white" style={{ background: GROUP_COLOR[def.group] }}>
          <Icon size={15} />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[0.9rem] font-semibold">
            {n}. {bt(def.label, t.lang)}
          </span>
          <span className="block truncate text-[0.76rem] text-ink-3">{snippet(block) || bt(def.desc, t.lang)}</span>
        </span>
      </button>
      <button onClick={onCopy} className="grid h-8 w-8 place-items-center rounded-[8px] text-ink-3 hover:bg-paper-2" aria-label={t("Gandakan", "Duplicate")} title={t("Gandakan", "Duplicate")}>
        <Copy size={14} />
      </button>
      <button onClick={onDelete} className="grid h-8 w-8 place-items-center rounded-[8px] text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label={t("Hapus", "Delete")} title={t("Hapus", "Delete")}>
        <Trash2 size={14} />
      </button>
    </li>
  );
}

function Inspector({
  block,
  pages,
  shop,
  products,
  focusField,
  onProp,
  onAi,
  onGoAdd,
}: {
  block: Block | null;
  pages: SitePage[];
  shop: SiteShop;
  products: SiteProduct[];
  focusField: string | null;
  onProp: (id: string, k: string, v: string) => void;
  onAi: () => void;
  onGoAdd: () => void;
}) {
  const t = useT();
  if (!block)
    return (
      <div className="grid place-items-center gap-3 py-10 text-center text-ink-2">
        <MousePointer2 size={28} className="text-iris" />
        <p>
          {t("Klik salah satu widget di halaman untuk mengubah isinya.", "Click a widget on the page to edit its content.")}
          <br />
          <span className="text-[0.88rem] text-ink-3">{t("Kamu juga bisa langsung mengetik di atas teksnya.", "You can also type directly on its text.")}</span>
        </p>
        <button className="btn btn-soft btn-sm" onClick={onGoAdd}>
          <Plus size={15} />{t(" Tambah widget", " Add widget")}
        </button>
      </div>
    );
  const def = BLOCK_DEFS[block.type];
  const Icon = ICONS[block.type];
  const reveal = (k: string) => {
    const el = document.querySelector<HTMLElement>(`[data-edit-field="${block.id}:${k}"]`);
    if (!el) return;
    scrollCanvas(el);
    el.animate([{ backgroundColor: "rgba(91,75,181,.22)" }, { backgroundColor: "transparent" }], { duration: 900 });
  };
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] text-white" style={{ background: GROUP_COLOR[def.group] }}>
          <Icon size={18} />
        </span>
        <div>
          <p className="font-semibold">{bt(def.label, t.lang)}</p>
          <p className="text-[0.82rem] text-ink-3">{bt(def.desc, t.lang)}</p>
        </div>
      </div>
      <p className="rounded-[12px] bg-paper-2 px-3 py-2 text-[0.82rem] text-ink-2">{t("Ubah di sini atau ketik langsung di halaman. Keduanya selalu sama.", "Edit here or type directly on the page. Both always stay in sync.")}</p>
      {(block.type === "hero" || block.type === "about") && (
        <button className="btn btn-cool btn-sm" onClick={onAi}>
          <Sparkles size={15} />{t(" Tulis sampul & cerita dengan AI", " Write cover & story with AI")}
        </button>
      )}
      {def.fields.map((f) => {
        const id = `${block.id}:${f.key}`;
        const active = focusField === id;
        const v = block.props[f.key] ?? "";
        const set = (x: string) => onProp(block.id, f.key, x);
        if (f.kind === "json") {
          if (block.type === "catalog" && block.props.mode !== "manual")
            return (
              <div key={f.key} className="rounded-[14px] border border-line bg-paper-2/60 p-3 text-[0.86rem] text-ink-2">
                <p>
                  {t("Kartu diambil otomatis dari ", "Cards are taken automatically from the ")}<b>{products.length}{t(" produk", " products")}</b>{t(" yang ditampilkan di menu Produk: nama, harga, foto, dan deskripsinya selalu sama.", " shown in the Products menu: names, prices, photos, and descriptions always match.")}
                </p>
                <p className="mt-1.5">
                  {t("Pilih ", "Choose ")}<b>{t("Atur sendiri", "Set up myself")}</b>{t(" di atas untuk mengubah, menambah, atau mengurutkan kartu sendiri.", " above to edit, add, or reorder the cards yourself.")}
                </p>
              </div>
            );
          return (
            <div key={f.key} className="block min-w-0">
              <span className="field-label">{bt(f.label, t.lang)}</span>
              {block.type === "navbar" ? (
                <NavEditor value={v} pages={pages} onChange={set} />
              ) : block.type === "contact" ? (
                <LinksEditor value={v} shop={shop} onChange={set} />
              ) : block.type === "testimonials" ? (
                <ReviewsEditor value={v} onChange={set} />
              ) : block.type === "faq" ? (
                <FaqEditor value={v} onChange={set} />
              ) : (
                <CardsEditor value={v} products={products} onChange={set} />
              )}
            </div>
          );
        }
        if (f.kind === "picks") {
          if (block.props.media === "none") return null;
          return (
            <div key={f.key} className="block min-w-0">
              <span className="field-label">{bt(f.label, t.lang)}</span>
              <ProductPicks value={v} products={products} onChange={set} />
              {f.hint && <span className="field-hint block">{bt(f.hint, t.lang)}</span>}
            </div>
          );
        }
        if (f.kind === "link")
          return (
            <div key={f.key} className="block">
              <span className="field-label">{bt(f.label, t.lang)}</span>
              <LinkPicker value={v} pages={pages} self={block.id} label={bt(f.label, t.lang)} onChange={set} />
              {f.hint && <span className="field-hint block">{bt(f.hint, t.lang)}</span>}
            </div>
          );
        return (
          <label key={f.key} className="block">
            <span className={cx("field-label", active && "!text-iris")}>{bt(f.label, t.lang)}</span>
            {f.kind === "select" ? (
              <select
                className="input w-full min-w-0"
                value={v}
                onChange={(e) => {
                  const nv = e.target.value;
                  // katalog pindah ke "Atur sendiri": mulai dari isi menu Produk supaya tinggal diubah
                  if (block.type === "catalog" && f.key === "mode" && nv === "manual" && !block.props.items) onProp(block.id, "items", JSON.stringify(products.map(cardFromProduct)));
                  onProp(block.id, f.key, nv);
                }}
              >
                {f.options?.map((o) => (
                  <option key={o.value} value={o.value}>
                    {bt(o.label, t.lang)}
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
            {f.hint && <span className="field-hint block">{bt(f.hint, t.lang)}</span>}
          </label>
        );
      })}
      {block.type === "gallery" && <p className="text-[0.84rem] text-ink-3">{t("Foto diambil otomatis dari menu Produk (yang ditampilkan).", "Photos are taken automatically from the Products menu (those shown).")}</p>}
      {block.type === "order" && <p className="text-[0.84rem] text-ink-3">{t("Pesanan dari formulir ini otomatis masuk ke menu Pesanan.", "Orders from this form go straight to the Orders menu.")}</p>}
    </div>
  );
}

/* ================= Terbitkan ================= */

function PublishModal({ open, onClose, slug: initialSlug, published, onDone }: { open: boolean; onClose: () => void; slug: string; published: boolean; onDone: (pub: boolean, slug: string) => Promise<string | null> }) {
  const t = useT();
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
    <Modal open={open} onClose={onClose} title={published ? t("Website sudah terbit", "Website is published") : t("Terbitkan website", "Publish website")} desc={t("Pilih alamat website tokomu, lalu bagikan link-nya ke pembeli.", "Choose your shop website address, then share the link with buyers.")}>
      <div className="grid gap-4">
        <Field label={t("Alamat website", "Website address")} hint={t("Huruf kecil, angka, dan tanda minus.", "Lowercase letters, numbers, and hyphens.")}>
          <div className="flex items-center overflow-hidden rounded-[14px] border-[1.5px] border-line bg-white focus-within:border-iris">
            <span className="pl-3.5 text-[0.9rem] whitespace-nowrap text-ink-3">{origin.replace(/^https?:\/\//, "")}/s/</span>
            <input className="min-h-[46px] w-full bg-transparent pr-3 font-semibold outline-none" value={slug} maxLength={40} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} aria-label={t("Alamat website", "Website address")} />
          </div>
        </Field>
        {err && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          {published && (
            <button className="btn btn-ghost" disabled={busy} onClick={() => go(false)}>
              {t("Sembunyikan website", "Hide website")}
            </button>
          )}
          <button className="btn btn-primary" disabled={busy || slug.length < 3} onClick={() => go(true)}>
            {busy ? <YarnLoader /> : <Globe size={17} />} {published ? t("Simpan & tetap terbit", "Save & stay published") : t("Terbitkan sekarang", "Publish now")}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ================= AI penulis profil ================= */

type ProfileCopy = Awaited<ReturnType<typeof aiWriteProfile>>["data"];

function ProfileAi({ open, onClose, onApply }: { open: boolean; onClose: () => void; onApply: (c: ProfileCopy) => void }) {
  const t = useT();
  const [a, setA] = useState({ since: "", special: "", buyers: "", tone: "hangat" });
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Awaited<ReturnType<typeof aiWriteProfile>> | null>(null);
  const [err, setErr] = useState("");
  return (
    <Modal open={open} onClose={onClose} title={t("Tulis profil toko dengan AI", "Write your shop profile with AI")} desc={t("Jawab pertanyaan singkat ini. AI menuliskan teks sampul dan cerita toko, lalu kamu bisa mengeditnya.", "Answer these short questions. AI writes the cover text and shop story, and then you can edit it.")}>
      <div className="grid gap-4">
        <Field label={t("Sejak kapan mulai berkarya?", "When did you start making?")}>
          <input className="input" value={a.since} onChange={(e) => setA({ ...a, since: e.target.value })} placeholder={t("2019, waktu hamil anak pertama", "2019, while expecting my first child")} maxLength={60} />
        </Field>
        <Field label={t("Apa yang spesial dari karyamu?", "What's special about your work?")}>
          <textarea className="input" rows={2} value={a.special} onChange={(e) => setA({ ...a, special: e.target.value })} placeholder={t("Motif khas daerah, bahan alami yang aman untuk anak", "Regional motifs, natural materials safe for kids")} maxLength={300} />
        </Field>
        <Field label={t("Siapa yang biasanya membeli?", "Who usually buys?")}>
          <input className="input" value={a.buyers} onChange={(e) => setA({ ...a, buyers: e.target.value })} placeholder={t("Kado ulang tahun anak, suvenir acara", "Kids' birthday gifts, event souvenirs")} maxLength={200} />
        </Field>
        <Field label={t("Gaya bahasa", "Tone of voice")}>
          <select className="input" value={a.tone} onChange={(e) => setA({ ...a, tone: e.target.value })}>
            <option value="hangat">{t("Hangat & bersahabat", "Warm & friendly")}</option>
            <option value="ceria">{t("Ceria & santai", "Cheerful & relaxed")}</option>
            <option value="elegan">{t("Elegan & tenang", "Elegant & calm")}</option>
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
              setErr(t("Asisten sedang tidak bisa dihubungi. Coba lagi sebentar.", "The assistant can't be reached right now. Try again in a moment."));
            }
            setBusy(false);
          }}
        >
          {busy ? <YarnLoader /> : <Sparkles size={17} />} {res ? t("Tulis ulang", "Rewrite") : t("Tulis", "Write")}
        </button>
        {res && (
          <button className="btn btn-primary" onClick={() => onApply(res.data)}>
            {t("Pakai teks ini", "Use this text")}
          </button>
        )}
      </div>
    </Modal>
  );
}

/* ================= Daftar halaman ================= */

type PageInfo = { name: string; path: string; desc: string };

function PagesView({
  pages,
  slug,
  published,
  onOpen,
  onNew,
  onEdit,
  onDelete,
  onMove,
}: {
  pages: SitePage[];
  slug: string;
  published: boolean;
  onOpen: (id: string) => void;
  onNew: () => void;
  onEdit: (p: SitePage) => void;
  onDelete: (p: SitePage) => void;
  onMove: (id: string, d: number) => void;
}) {
  const t = useT();
  const url = (path: string) => `/s/${slug}${path ? `/${path}` : ""}`;
  return (
    <main className="scroll-soft min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-[0.78rem] font-bold tracking-[0.14em] text-iris uppercase">{t("Langkah 1", "Step 1")}</p>
            <h1 className="mt-1 text-[1.7rem] leading-tight font-semibold sm:text-[2rem]">{t("Halaman website", "Website pages")}</h1>
            <p className="mt-1.5 max-w-xl text-ink-2">{t("Pilih halaman yang mau diubah, lalu susun widget di dalamnya. Menu Atas dan tema berlaku untuk semua halaman.", "Choose the page you want to edit, then arrange widgets in it. The Top Menu and theme apply to all pages.")}</p>
          </div>
          <button className="btn btn-primary shrink-0 self-start sm:self-auto" onClick={onNew} disabled={pages.length >= MAX_PAGES}>
            <Plus size={17} />{t(" Halaman baru", " New page")}
          </button>
        </div>

        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {pages.map((p, i) => {
            const home = i === 0;
            return (
              <li key={p.id} className="card flex min-w-0 flex-col p-4 sm:p-5">
                <div className="flex min-w-0 items-start gap-3">
                  <span className={cx("grid h-11 w-11 shrink-0 place-items-center rounded-[12px]", home ? "bg-iris text-white" : "bg-iris-soft text-iris-deep")}>{home ? <HomeIcon size={19} /> : <FileText size={19} />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-[1.08rem] font-semibold">{p.name}</span>
                      {home && <Badge tone="iris">{t("Beranda", "Home")}</Badge>}
                    </p>
                    <p className="truncate font-mono text-[0.8rem] text-ink-3">{url(p.path)}</p>
                  </div>
                  {!home && (
                    <div className="flex shrink-0 items-center">
                      <button className="btn btn-ghost btn-sm btn-icon" disabled={i <= 1} onClick={() => onMove(p.id, -1)} aria-label={t(`Naikkan ${p.name}`, `Move ${p.name} up`)} title={t("Naikkan", "Move up")}>
                        <ArrowUp size={15} />
                      </button>
                      <button className="btn btn-ghost btn-sm btn-icon" disabled={i === pages.length - 1} onClick={() => onMove(p.id, 1)} aria-label={t(`Turunkan ${p.name}`, `Move ${p.name} down`)} title={t("Turunkan", "Move down")}>
                        <ArrowDown size={15} />
                      </button>
                    </div>
                  )}
                </div>
                <p className={cx("mt-3 line-clamp-2 text-[0.9rem]", p.desc ? "text-ink-2" : "text-ink-3 italic")}>{p.desc || t("Belum ada deskripsi halaman.", "No page description yet.")}</p>
                <p className="mt-2 text-[0.8rem] text-ink-3">{p.blocks.length}{t(" widget", " widgets")}</p>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
                  <button className="btn btn-primary btn-sm" onClick={() => onOpen(p.id)}>
                    <PenLine size={15} />{t(" Ubah isi", " Edit content")}
                  </button>
                  <button className="btn btn-soft btn-sm" onClick={() => onEdit(p)}>
                    <Pencil size={14} />{t(" Nama & alamat", " Name & address")}
                  </button>
                  {published && (
                    <a className="btn btn-ghost btn-sm" href={url(p.path)} target="_blank" rel="noreferrer" aria-label={t(`Lihat ${p.name}`, `View ${p.name}`)}>
                      <ExternalLink size={14} />
                    </a>
                  )}
                  {!home && (
                    <button className="btn btn-ghost btn-sm ml-auto text-bad hover:!bg-bad-soft" onClick={() => onDelete(p)} aria-label={t(`Hapus ${p.name}`, `Delete ${p.name}`)}>
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
          <li className="flex min-w-0 flex-col rounded-[20px] border-2 border-dashed border-line-2 p-4 sm:p-5">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-paper-2 text-ink-2">
                <ShoppingBag size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-[1.08rem] font-semibold">{t("Semua produk", "All products")}</span>
                  <Badge>{t("Otomatis", "Automatic")}</Badge>
                </p>
                <p className="truncate font-mono text-[0.8rem] text-ink-3">{url("produk")}</p>
              </div>
            </div>
            <p className="mt-3 text-[0.9rem] text-ink-2">{t("Berisi semua kartu dari widget Katalog. Tidak perlu diatur: isinya mengikuti Katalog.", "Contains every card from the Catalogue widget. Nothing to set up: it follows the Catalogue.")}</p>
            {published && (
              <div className="mt-4 border-t border-line pt-3">
                <a className="btn btn-ghost btn-sm" href={url("produk")} target="_blank" rel="noreferrer">
                  <ExternalLink size={14} />{t(" Lihat", " View")}
                </a>
              </div>
            )}
          </li>
        </ul>
        <p className="mt-4 text-[0.84rem] text-ink-3">
          {pages.length}{t(" dari maksimal ", " of max ")}{MAX_PAGES}{t(" halaman.", " pages.")}
        </p>
      </div>
    </main>
  );
}

function PageModal({
  open,
  page,
  home,
  slug,
  taken,
  onClose,
  onSave,
}: {
  open: boolean;
  page: SitePage | null;
  home: boolean;
  slug: string;
  taken: string[];
  onClose: () => void;
  onSave: (info: PageInfo, addToNav: boolean) => void;
}) {
  const t = useT();
  const [name, setName] = useState("");
  const [path, setPath] = useState("");
  const [desc, setDesc] = useState("");
  const [touched, setTouched] = useState(false);
  const [nav, setNav] = useState(true);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!open) return;
    setName(page?.name ?? "");
    setPath(page?.path ?? "");
    setDesc(page?.desc ?? "");
    setTouched(!!page);
    setNav(true);
    setErr("");
  }, [open, page]);
  const submit = () => {
    const n = name.trim();
    const pth = home ? "" : toPath(path);
    if (n.length < 2) return setErr(t("Nama halaman minimal 2 huruf.", "Page name must be at least 2 characters."));
    if (!home && !pth) return setErr(t("Alamat halaman wajib diisi (huruf kecil, angka, tanda minus).", "Page address is required (lowercase letters, numbers, hyphens)."));
    if (!home && RESERVED_PATHS.has(pth)) return setErr(t(`Alamat “${pth}” dipakai sistem. Pilih alamat lain.`, `The address “${pth}” is used by the system. Choose another address.`));
    if (!home && taken.includes(pth)) return setErr(t("Alamat itu sudah dipakai halaman lain.", "That address is already used by another page."));
    onSave({ name: n.slice(0, 40), path: pth, desc: desc.trim().slice(0, 200) }, !page && nav);
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={page ? t(`Ubah halaman “${page.name}”`, `Edit page “${page.name}”`) : t("Halaman baru", "New page")}
      desc={page ? t("Nama tampil di daftar dan menu, alamat dipakai di link, deskripsi tampil di hasil pencarian Google.", "The name shows in the list and menu, the address is used in the link, the description shows in Google search results.") : t("Halaman baru dimulai dengan satu widget teks. Kamu bisa menambah widget apa pun setelahnya.", "A new page starts with one text widget. You can add any widget afterwards.")}
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field label={t("Nama halaman", "Page name")} required>
          <input
            className="input"
            value={name}
            maxLength={40}
            autoFocus
            placeholder={t("Contoh: Cara Pesan", "Example: How to Order")}
            onChange={(e) => {
              setName(e.target.value);
              if (!touched && !home) setPath(toPath(e.target.value));
            }}
          />
        </Field>
        {!home && (
          <Field label={t("Alamat halaman", "Page address")} hint={t("Huruf kecil, angka, dan tanda minus.", "Lowercase letters, numbers, and hyphens.")} required>
            <div className="flex min-w-0 items-center overflow-hidden rounded-[14px] border-[1.5px] border-line bg-white focus-within:border-iris">
              <span className="shrink-0 truncate pl-3 text-[0.86rem] text-ink-3 sm:max-w-none">/s/{slug}/</span>
              <input
                className="min-h-[46px] w-full min-w-0 bg-transparent pr-3 font-semibold outline-none"
                value={path}
                maxLength={40}
                aria-label={t("Alamat halaman", "Page address")}
                onChange={(e) => {
                  setTouched(true);
                  setPath(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                }}
              />
            </div>
          </Field>
        )}
        <Field label={t("Deskripsi halaman", "Page description")} hint={t("1–2 kalimat tentang isi halaman ini.", "1–2 sentences about this page's content.")}>
          <textarea className="input min-h-[84px]" value={desc} maxLength={200} placeholder={t("Contoh: Langkah memesan, ongkos kirim, dan waktu pengerjaan.", "Example: How to order, shipping costs, and making time.")} onChange={(e) => setDesc(e.target.value)} />
        </Field>
        {!page && (
          <label className="flex items-center gap-2.5 text-[0.95rem] font-medium">
            <input type="checkbox" className="h-5 w-5 accent-[var(--color-iris)]" checked={nav} onChange={(e) => setNav(e.target.checked)} />
            {t("Tambahkan ke Menu Atas", "Add to the Top Menu")}
          </label>
        )}
        {err && (
          <p className="rounded-[12px] bg-bad-soft px-3 py-2 text-[0.9rem] font-semibold text-bad" role="alert">
            {err}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t("Batal", "Cancel")}
          </button>
          <button className="btn btn-primary">
            <Check size={16} /> {page ? t("Simpan", "Save") : t("Buat halaman", "Create page")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
