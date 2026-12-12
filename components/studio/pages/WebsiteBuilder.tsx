"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, ArrowUp, ArrowDown, Trash2, Copy, Monitor, Smartphone, Sparkles, Globe, EyeOff, ExternalLink, Check, LayoutTemplate, Palette, Plus } from "lucide-react";
import { BLOCK_DEFS, BLOCK_ORDER, THEMES, makeBlock, type Block, type BlockType, type ThemeId } from "@/lib/blocks";
import { saveSite, publishSite } from "@/lib/actions/studio";
import { aiWriteProfile } from "@/lib/actions/ai";
import { SiteRenderer, type SiteShop, type SiteProduct } from "@/components/site/SiteRenderer";
import { PageHeader, Segmented, Field, Modal, AiSource, YarnLoader, Badge, useToast, cx } from "@/components/ui";

export function WebsiteBuilder({
  shop,
  published,
  initialBlocks,
  products,
}: {
  shop: SiteShop;
  published: boolean;
  initialBlocks: Block[];
  products: SiteProduct[];
}) {
  const [blocks, setBlocks] = useState<Block[]>(initialBlocks);
  const [theme, setTheme] = useState<ThemeId>((shop.theme in THEMES ? shop.theme : "hangat") as ThemeId);
  const [selected, setSelected] = useState<string | null>(initialBlocks[0]?.id ?? null);
  const [device, setDevice] = useState<"desktop" | "hp">("desktop");
  const [tab, setTab] = useState<"blok" | "tema">("blok");
  const [save, setSave] = useState<"idle" | "saving" | "saved">("idle");
  const [dragging, setDragging] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const first = useRef(true);
  const toast = useToast();

  // Simpan otomatis 700 ms setelah perubahan terakhir
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSave("saving");
    const t = setTimeout(async () => {
      const r = await saveSite(blocks, theme);
      setSave(r.ok ? "saved" : "idle");
      if (!r.ok) toast(r.error, "bad");
    }, 700);
    return () => clearTimeout(t);
  }, [blocks, theme, toast]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const insert = (type: BlockType, at?: number) => {
    const b = makeBlock(type);
    setBlocks((x) => {
      const i = at ?? x.length;
      return [...x.slice(0, i), b, ...x.slice(i)];
    });
    setSelected(b.id);
    setTab("blok");
  };

  const onDragStart = (e: DragStartEvent) => setDragging(String(e.active.id));
  const onDragEnd = (e: DragEndEvent) => {
    setDragging(null);
    const a = String(e.active.id);
    const o = e.over ? String(e.over.id) : null;
    if (!o) return;
    if (a.startsWith("palette:")) {
      const type = a.slice(8) as BlockType;
      const idx = blocks.findIndex((b) => b.id === o);
      insert(type, idx === -1 ? undefined : idx);
      return;
    }
    if (a !== o) {
      setBlocks((x) => {
        const from = x.findIndex((b) => b.id === a);
        const to = x.findIndex((b) => b.id === o);
        return from < 0 || to < 0 ? x : arrayMove(x, from, to);
      });
    }
  };

  const moveBy = (id: string, d: number) =>
    setBlocks((x) => {
      const i = x.findIndex((b) => b.id === id);
      const j = i + d;
      return j < 0 || j >= x.length ? x : arrayMove(x, i, j);
    });

  const sel = blocks.find((b) => b.id === selected) ?? null;
  const previewShop = { ...shop, theme };

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Jendela etalase"
        title="Website Toko"
        desc="Seret blok dari kiri ke halaman, geser untuk mengurutkan, klik untuk mengubah isinya. Semua tersimpan otomatis."
        action={
          <>
            <span className="flex items-center gap-2 text-[0.9375rem] font-semibold text-ink-2" aria-live="polite">
              {save === "saving" ? <><YarnLoader size={18} className="text-coral" />Menyimpan…</> : save === "saved" ? <><Check size={18} className="text-ok" />Tersimpan</> : null}
            </span>
            <button className="btn btn-ghost" onClick={() => setAiOpen(true)}><Sparkles size={18} /> Tulis profil dengan AI</button>
          </>
        }
      />

      <PublishBar slug={shop.slug} published={published} />

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
        <div className="mt-6 grid gap-5 @5xl:grid-cols-[230px_minmax(0,1fr)_320px]">
          {/* Palet blok */}
          <aside className="card h-fit p-4 @5xl:sticky @5xl:top-4">
            <p className="mb-1 flex items-center gap-2 px-1 font-semibold"><LayoutTemplate size={18} className="text-coral" /> Blok</p>
            <p className="mb-3 px-1 text-[0.9rem] text-ink-3">Seret ke halaman, atau klik +</p>
            <ul className="grid gap-2 @xl:grid-cols-2 @5xl:grid-cols-1">
              {BLOCK_ORDER.map((t) => (
                <PaletteItem key={t} type={t} onAdd={() => insert(t)} />
              ))}
            </ul>
          </aside>

          {/* Kanvas */}
          <section className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <Segmented
                label="Pratinjau"
                value={device}
                onChange={setDevice}
                options={[
                  { value: "desktop", label: <><Monitor size={16} />Laptop</> },
                  { value: "hp", label: <><Smartphone size={16} />HP</> },
                ]}
              />
              <span className="text-[0.9375rem] text-ink-3">{blocks.length} blok · tema {THEMES[theme].name}</span>
            </div>
            <Canvas device={device}>
              <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
                <SiteRenderer
                  shop={previewShop}
                  blocks={blocks}
                  products={products}
                  preview
                  renderBlock={(b, node) => (
                    <SortableBlock
                      block={b}
                      selected={b.id === selected}
                      onSelect={() => {
                        setSelected(b.id);
                        setTab("blok");
                      }}
                      onUp={() => moveBy(b.id, -1)}
                      onDown={() => moveBy(b.id, 1)}
                      onCopy={() => {
                        const c = { ...makeBlock(b.type), props: { ...b.props } };
                        setBlocks((x) => {
                          const i = x.findIndex((y) => y.id === b.id);
                          return [...x.slice(0, i + 1), c, ...x.slice(i + 1)];
                        });
                      }}
                      onDelete={() => {
                        setBlocks((x) => x.filter((y) => y.id !== b.id));
                        if (selected === b.id) setSelected(null);
                      }}
                    >
                      {node}
                    </SortableBlock>
                  )}
                />
              </SortableContext>
              {blocks.length === 0 && <EmptyDrop />}
            </Canvas>
          </section>

          {/* Inspektur */}
          <aside className="card h-fit p-5 @5xl:sticky @5xl:top-4">
            <div className="mb-5">
              <Segmented
                label="Panel"
                value={tab}
                onChange={setTab}
                options={[
                  { value: "blok", label: <><LayoutTemplate size={15} />Isi blok</> },
                  { value: "tema", label: <><Palette size={15} />Tema</> },
                ]}
              />
            </div>
            {tab === "tema" ? (
              <div className="grid gap-3">
                {(Object.keys(THEMES) as ThemeId[]).map((id) => {
                  const t = THEMES[id];
                  const active = id === theme;
                  return (
                    <button
                      key={id}
                      onClick={() => setTheme(id)}
                      aria-pressed={active}
                      className={cx(
                        "rounded-2xl border p-4 text-left transition-all duration-300",
                        active ? "border-ink shadow-[var(--shadow-2)]" : "border-line hover:-translate-y-0.5 hover:border-ink-3"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{t.name}</span>
                        {active && <Check size={18} className="text-ok" />}
                      </div>
                      <p className="mt-1 text-[0.9rem] text-ink-2">{t.desc}</p>
                      <div className="mt-3 flex gap-1.5">
                        {t.swatch.map((c) => <span key={c} className="h-6 w-6 rounded-full border border-black/10" style={{ background: c }} />)}
                        <span className="ml-auto text-[1.3rem] leading-none" style={{ fontFamily: t.vars["--s-display"], color: t.swatch[1] }}>Aa</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : sel ? (
              <div className="grid gap-4">
                <div>
                  <p className="font-display text-[1.3rem] font-semibold">{BLOCK_DEFS[sel.type].label}</p>
                  <p className="text-[0.9375rem] text-ink-2">{BLOCK_DEFS[sel.type].desc}</p>
                </div>
                {BLOCK_DEFS[sel.type].fields.map((f) => (
                  <Field key={f.key} label={f.label} hint={f.hint}>
                    {f.kind === "textarea" ? (
                      <textarea
                        className="input"
                        rows={3}
                        value={sel.props[f.key] ?? ""}
                        maxLength={600}
                        onChange={(e) => setBlocks((x) => x.map((b) => (b.id === sel.id ? { ...b, props: { ...b.props, [f.key]: e.target.value } } : b)))}
                      />
                    ) : (
                      <input
                        className="input"
                        value={sel.props[f.key] ?? ""}
                        maxLength={140}
                        onChange={(e) => setBlocks((x) => x.map((b) => (b.id === sel.id ? { ...b, props: { ...b.props, [f.key]: e.target.value } } : b)))}
                      />
                    )}
                  </Field>
                ))}
                {sel.type === "catalog" && <p className="rounded-xl bg-sea-soft/70 p-3 text-[0.9375rem]">Isi katalog diambil dari menu Produk (yang dicentang “tampilkan”).</p>}
                {sel.type === "contact" && <p className="rounded-xl bg-sea-soft/70 p-3 text-[0.9375rem]">Nomor WhatsApp, Instagram, dan kota diambil dari Pengaturan.</p>}
              </div>
            ) : (
              <p className="text-ink-2">Klik salah satu blok di halaman untuk mengubah isinya.</p>
            )}
          </aside>
        </div>
        <DragOverlay dropAnimation={{ duration: 220, easing: "cubic-bezier(0.22,1,0.36,1)" }}>
          {dragging?.startsWith("palette:") ? (
            <div className="rounded-2xl border border-coral bg-card px-4 py-3 font-semibold shadow-[var(--shadow-3)]">
              {BLOCK_DEFS[dragging.slice(8) as BlockType].label}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <ProfileAi
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        onApply={(c) => {
          setBlocks((x) => {
            let next = x.map((b) =>
              b.type === "hero"
                ? { ...b, props: { ...b.props, eyebrow: c.eyebrow, title: c.title, subtitle: c.subtitle } }
                : b.type === "about"
                  ? { ...b, props: { ...b.props, title: c.about_title, body: c.about_body } }
                  : b
            );
            if (!next.some((b) => b.type === "hero")) next = [makeBlock("hero", { eyebrow: c.eyebrow, title: c.title, subtitle: c.subtitle }), ...next];
            if (!next.some((b) => b.type === "about")) next = [...next.slice(0, 1), makeBlock("about", { title: c.about_title, body: c.about_body }), ...next.slice(1)];
            return next;
          });
          setAiOpen(false);
          toast("Teks sampul & cerita toko diperbarui");
        }}
      />
    </div>
  );
}

function PaletteItem({ type, onAdd }: { type: BlockType; onAdd: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `palette:${type}` });
  return (
    <li
      ref={setNodeRef}
      className={cx(
        "group flex items-center gap-2 rounded-xl border border-line bg-paper-2/50 py-1 pr-1 pl-2 transition-all duration-300 hover:border-coral hover:bg-card",
        isDragging && "opacity-40"
      )}
    >
      <button {...listeners} {...attributes} className="flex min-h-[40px] flex-1 cursor-grab items-center gap-2 text-left active:cursor-grabbing" aria-label={`Seret blok ${BLOCK_DEFS[type].label}`}>
        <GripVertical size={16} className="text-ink-3 group-hover:text-coral" />
        <span className="text-[0.95rem] font-semibold">{BLOCK_DEFS[type].label}</span>
      </button>
      <button onClick={onAdd} className="grid h-9 w-9 place-items-center rounded-lg text-ink-3 transition-colors hover:bg-coral hover:text-white" aria-label={`Tambah blok ${BLOCK_DEFS[type].label}`}>
        <Plus size={17} />
      </button>
    </li>
  );
}

function Canvas({ device, children }: { device: "desktop" | "hp"; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: "canvas" });
  return (
    <div className={cx("rounded-[22px] border bg-paper-2/70 p-3 transition-colors", isOver ? "border-coral" : "border-line")}>
      <div className="mb-2 flex items-center gap-1.5 px-2">
        <span className="h-2.5 w-2.5 rounded-full bg-[#e3b3a6]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#ead29f]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#b5d3c8]" />
      </div>
      <div
        ref={setNodeRef}
        className="scroll-soft mx-auto h-[72vh] overflow-y-auto overflow-x-hidden rounded-2xl border border-line bg-card shadow-[var(--shadow-2)] transition-[max-width] duration-500"
        style={{ maxWidth: device === "hp" ? 390 : "100%" }}
      >
        {children}
      </div>
    </div>
  );
}

function EmptyDrop() {
  return <div className="m-6 rounded-2xl border-2 border-dashed border-line-2 p-10 text-center text-ink-2">Halaman kosong. Seret blok “Sampul” ke sini untuk memulai.</div>;
}

function SortableBlock({
  block,
  selected,
  onSelect,
  onUp,
  onDown,
  onCopy,
  onDelete,
  children,
}: {
  block: Block;
  selected: boolean;
  onSelect: () => void;
  onUp: () => void;
  onDown: () => void;
  onCopy: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } = useSortable({ id: block.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cx("group/blk relative", isDragging && "z-20 opacity-70")}
    >
      {isOver && !isDragging && <div className="absolute inset-x-4 -top-[3px] z-20 h-[6px] rounded-full bg-coral" />}
      <div className="pointer-events-none select-none">{children}</div>
      <button
        onClick={onSelect}
        aria-label={`Pilih blok ${BLOCK_DEFS[block.type].label}`}
        className={cx(
          "absolute inset-0 z-10 transition-all duration-200",
          selected ? "shadow-[inset_0_0_0_3px_#C4523A]" : "hover:shadow-[inset_0_0_0_2px_rgba(196,82,58,.55)]"
        )}
      />
      <div
        className={cx(
          "absolute top-3 right-3 z-20 flex items-center gap-0.5 rounded-full bg-ink p-1 text-paper shadow-[var(--shadow-3)] transition-all duration-200",
          selected ? "opacity-100" : "pointer-events-none translate-y-1 opacity-0 group-hover/blk:pointer-events-auto group-hover/blk:translate-y-0 group-hover/blk:opacity-100"
        )}
      >
        <span className="px-2.5 text-[0.875rem] font-semibold">{BLOCK_DEFS[block.type].label}</span>
        <button {...listeners} {...attributes} className="grid h-8 w-8 cursor-grab place-items-center rounded-full hover:bg-white/15 active:cursor-grabbing" aria-label="Seret untuk memindah">
          <GripVertical size={16} />
        </button>
        <button onClick={onUp} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/15" aria-label="Naikkan"><ArrowUp size={16} /></button>
        <button onClick={onDown} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/15" aria-label="Turunkan"><ArrowDown size={16} /></button>
        <button onClick={onCopy} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/15" aria-label="Gandakan"><Copy size={15} /></button>
        <button onClick={onDelete} className="grid h-8 w-8 place-items-center rounded-full hover:bg-[#B4372E]" aria-label="Hapus blok"><Trash2 size={15} /></button>
      </div>
    </div>
  );
}

function PublishBar({ slug: initialSlug, published: initialPublished }: { slug: string; published: boolean }) {
  const [slug, setSlug] = useState(initialSlug);
  const [published, setPublished] = useState(initialPublished);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [origin, setOrigin] = useState("");
  const router = useRouter();
  const toast = useToast();
  useEffect(() => setOrigin(window.location.origin), []);
  const go = async (pub: boolean) => {
    setBusy(true);
    const r = await publishSite(pub, slug);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setErr("");
    setSlug(r.slug);
    setPublished(pub);
    toast(pub ? "Website terbit! Bagikan link-nya." : "Website disembunyikan");
    router.refresh();
  };
  const url = `${origin}/s/${slug}`;
  return (
    <section className={cx("card flex flex-wrap items-center gap-4 p-4 @3xl:flex-nowrap", published ? "bg-ok-soft/50" : "")}>
      <div className="flex items-center gap-3">
        {published ? <Badge tone="ok"><Globe size={15} />Terbit</Badge> : <Badge><EyeOff size={15} />Belum terbit</Badge>}
      </div>
      <label className="flex min-w-[240px] flex-1 items-center overflow-hidden rounded-[14px] border-[1.5px] border-line bg-white focus-within:border-coral">
        <span className="pl-4 text-[0.95rem] whitespace-nowrap text-ink-3">{origin.replace(/^https?:\/\//, "")}/s/</span>
        <input
          className="min-h-[46px] w-full bg-transparent pr-3 font-semibold outline-none"
          value={slug}
          onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
          aria-label="Alamat website"
          maxLength={40}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {published && (
          <>
            <a href={`/s/${slug}`} target="_blank" className="btn btn-ghost btn-sm"><ExternalLink size={16} /> Buka</a>
            <button className="btn btn-ghost btn-sm" onClick={() => { navigator.clipboard?.writeText(url); toast("Link disalin"); }}><Copy size={16} /> Salin</button>
          </>
        )}
        <button className={cx("btn btn-sm", published ? "btn-soft" : "btn-primary")} disabled={busy} onClick={() => go(!published || slug !== initialSlug ? true : false)}>
          {busy ? <YarnLoader size={18} /> : published ? (slug !== initialSlug ? "Simpan alamat" : "Sembunyikan") : "Terbitkan"}
        </button>
      </div>
      {err && <p role="alert" className="w-full font-medium text-bad">{err}</p>}
    </section>
  );
}

function ProfileAi({ open, onClose, onApply }: { open: boolean; onClose: () => void; onApply: (c: Awaited<ReturnType<typeof aiWriteProfile>>["data"]) => void }) {
  const [a, setA] = useState({ since: "", special: "", buyers: "", tone: "hangat" });
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Awaited<ReturnType<typeof aiWriteProfile>> | null>(null);
  return (
    <Modal open={open} onClose={onClose} title="Tulis profil toko" desc="Jawab tiga pertanyaan singkat. AI menulis teks sampul dan cerita toko sekali saja, lalu kamu bisa mengeditnya.">
      <div className="grid gap-4">
        <Field label="Sejak kapan mulai merajut?"><input className="input" value={a.since} onChange={(e) => setA({ ...a, since: e.target.value })} placeholder="2019, waktu hamil anak pertama" maxLength={60} /></Field>
        <Field label="Apa yang spesial dari karyamu?"><textarea className="input" rows={2} value={a.special} onChange={(e) => setA({ ...a, special: e.target.value })} placeholder="Motif bertema laut, benang milk cotton yang aman untuk bayi" maxLength={300} /></Field>
        <Field label="Siapa yang biasanya membeli?"><input className="input" value={a.buyers} onChange={(e) => setA({ ...a, buyers: e.target.value })} placeholder="Kado ulang tahun anak, suvenir acara" maxLength={200} /></Field>
        <Field label="Gaya bahasa">
          <select className="input" value={a.tone} onChange={(e) => setA({ ...a, tone: e.target.value })}>
            <option value="hangat">Hangat & bersahabat</option>
            <option value="ceria">Ceria & santai</option>
            <option value="elegan">Elegan & tenang</option>
          </select>
        </Field>
      </div>
      {res && (
        <div className="mt-6 rounded-2xl border border-line bg-paper-2/50 p-5">
          <AiSource source={res.source} note={res.note} />
          <p className="mt-3 text-[0.9375rem] font-semibold text-ink-2">{res.data.eyebrow}</p>
          <p className="mt-1 font-display text-[1.4rem] leading-tight font-semibold">{res.data.title}</p>
          <p className="mt-2 text-ink-2">{res.data.subtitle}</p>
          <div className="stitch-line my-4" />
          <p className="font-semibold">{res.data.about_title}</p>
          <p className="mt-1 text-ink-2">{res.data.about_body}</p>
        </div>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          className="btn btn-dark"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setRes(await aiWriteProfile(a));
            setBusy(false);
          }}
        >
          {busy ? <YarnLoader /> : <><Sparkles size={18} /> {res ? "Tulis ulang" : "Tulis"}</>}
        </button>
        {res && <button className="btn btn-primary" onClick={() => onApply(res.data)}>Pakai teks ini</button>}
      </div>
    </Modal>
  );
}
