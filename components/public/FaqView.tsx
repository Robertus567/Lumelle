"use client";
import { useT } from "@/components/common/Lang";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Search, ChevronDown, Sparkles, Send, RotateCcw, MessageCircleQuestion } from "lucide-react";
import { faqsFor, FAQ_CATS, localAnswer, tokens, type FaqCat } from "@/lib/kb";
import { FAQ_CAT_EN, tokensEn } from "@/lib/kb-en";
import type { Pair } from "@/lib/i18n";
import { askFaq, type FaqTurn } from "@/lib/actions/faq";
import { cx } from "@/components/ui";
import { play } from "@/lib/client/sfx";
import { Showpiece } from "./Showpiece";

const CAT_COLOR: Record<FaqCat, string> = {
  "Mengenal Lumelle": "#9B2C5E",
  "Mulai memakai": "#1E7C74",
  "Pesanan & tim": "#6A4FB0",
  "Produk & harga": "#D9841C",
  "Stok & keuangan": "#3E7CC2",
  "Website toko": "#E8708F",
  "Asisten AI": "#5B4BB5",
  "Ruang kerja 3D": "#B5653A",
  "Akun & keamanan": "#5B5870",
};

const SUGGEST: Pair[] = [
  ["Lumelle itu apa?", "What is Lumelle?"],
  ["Cara bikin website toko?", "How do I make a shop website?"],
  ["Gimana hitung harga jual?", "How do I calculate a selling price?"],
  ["Bisa buat akun karyawan?", "Can I create employee accounts?"],
];

export function FaqView() {
  const [cat, setCat] = useState<FaqCat | "Semua">("Semua");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState<string | null>("apa");

  const t = useT();
  const FAQS = faqsFor(t.lang);
  const words = (t.lang === "en" ? tokensEn : tokens)(term);
  const list = FAQS.filter((f) => (cat === "Semua" || f.cat === cat) && (!words.length || words.every((w) => `${f.q} ${f.a} ${f.keys.join(" ")}`.toLowerCase().includes(w))));
  const catName = (c: FaqCat | "Semua") => (c === "Semua" ? t("Semua", "All") : t.lang === "en" ? FAQ_CAT_EN[c] : c);

  const reveal = (id: string) => {
    setCat("Semua");
    setTerm("");
    setOpen(id);
    requestAnimationFrame(() => document.getElementById(`faq-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="bg-aurora pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-4xl px-5 pt-14 pb-10 text-center md:px-8 md:pt-20">
          <Showpiece variant="tanya" className="mx-auto -mt-4 mb-2 h-[190px] w-full max-w-[420px] sm:h-[230px]" />
          <p className="eyebrow text-teal">{t("Pusat bantuan", "Help centre")}</p>
          <h1 className="mt-3 font-display text-[2.5rem] leading-[1.05] sm:text-[3.3rem]">{t("Ada pertanyaan? Kami bantu jawab.", "Got a question? We'll help answer it.")}</h1>
          <p className="mx-auto mt-4 max-w-xl text-[1.08rem] text-ink-2">{t("Cari di daftar pertanyaan, atau tanyakan langsung ke asisten di bawah.", "Search the question list, or ask the assistant below directly.")}</p>
          <label className="relative mx-auto mt-8 block max-w-xl">
            <Search size={19} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-3" />
            <input className="input !min-h-[56px] rounded-full pl-12 text-[1.05rem] shadow-[var(--shadow-2)]" placeholder={t("Cari, mis. “website”, “harga”, “karyawan”", "Search, e.g. “website”, “price”, “employee”")} value={term} onChange={(e) => setTerm(e.target.value)} aria-label={t("Cari pertanyaan", "Search questions")} />
          </label>
          <a href="#asisten" className="btn btn-soft btn-sm mx-auto mt-4 inline-flex lg:hidden">
            <Sparkles size={15} />{t(" Tanya asisten AI", " Ask the AI assistant")}
          </a>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-5 pb-20 md:px-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-label={t("Daftar pertanyaan", "Question list")} className="min-w-0">
          <div className="no-scrollbar -mx-5 mb-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
            {(["Semua", ...FAQ_CATS] as const).map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={cx("min-h-[40px] shrink-0 rounded-full border px-4 text-[0.9rem] font-semibold transition-colors", cat === c ? "border-transparent text-white" : "border-line bg-white text-ink-2 hover:border-ink-3")}
                style={cat === c ? { background: c === "Semua" ? "var(--color-ink)" : CAT_COLOR[c] } : undefined}
              >
                {catName(c)}
              </button>
            ))}
          </div>
          {list.length === 0 ? (
            <div className="card p-8 text-center text-ink-2">
              {t("Tidak ada pertanyaan yang cocok. Coba tanyakan ke asisten, ya.", "No matching questions. Try asking the assistant.")}
              <a href="#asisten" className="btn btn-soft btn-sm mx-auto mt-4 flex w-fit">
                <Sparkles size={15} />{t(" Tanya asisten", " Ask the assistant")}
              </a>
            </div>
          ) : (
            <div className="grid gap-3">
              {list.map((f) => {
                const isOpen = open === f.id;
                return (
                  <div key={f.id} id={`faq-${f.id}`} className={cx("card overflow-hidden transition-shadow", isOpen && "shadow-[var(--shadow-2)]")}>
                    <button
                      className="flex w-full items-center gap-3 px-5 py-4 text-left"
                      aria-expanded={isOpen}
                      aria-controls={`faq-a-${f.id}`}
                      data-sfx={isOpen ? "close" : "open"}
                      onClick={() => setOpen(isOpen ? null : f.id)}
                    >
                      <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: CAT_COLOR[f.cat] }} />
                      <span className="flex-1 text-[1.05rem] font-semibold">{f.q}</span>
                      <ChevronDown size={20} className={cx("shrink-0 text-ink-3 transition-transform duration-300", isOpen && "rotate-180")} />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={`faq-a-${f.id}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <div className="px-5 pb-5 pl-[38px]">
                            <p className="leading-relaxed text-ink-2">{f.a}</p>
                            <p className="mt-3 text-[0.8rem] font-semibold" style={{ color: CAT_COLOR[f.cat] }}>
                              {catName(f.cat)}
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <aside id="asisten" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          <Assistant onRelated={reveal} />
        </aside>
      </div>
    </>
  );
}

type Msg = { role: "user" | "bot"; text: string; related?: string[] };

function Assistant({ onRelated }: { onRelated: (id: string) => void }) {
  const t = useT();
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "bot", text: t("Halo! Aku asisten Lumelle. Tanyakan apa saja soal cara memakai aplikasi ini, aku jawab dengan bahasa yang sederhana.", "Hi! I'm the Lumelle assistant. Ask me anything about using this app, and I'll answer in simple language.") },
  ]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const FAQS = faqsFor(t.lang);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

  const send = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    setText("");
    const history: FaqTurn[] = msgs.slice(1).map((m) => ({ role: m.role, text: m.text }));
    setMsgs((m) => [...m, { role: "user", text: question }]);
    setBusy(true);
    let reply: Msg;
    try {
      const r = await askFaq(question, history);
      reply = { role: "bot", text: r.answer, related: r.related };
    } catch {
      const l = localAnswer(question, t.lang);
      reply = { role: "bot", text: l.answer, related: l.related };
    }
    setBusy(false);
    setMsgs((m) => [...m, reply]);
    play("success");
  };

  return (
    <section className="flex h-[min(640px,80dvh)] flex-col overflow-hidden rounded-[26px] bg-white shadow-[var(--shadow-3)]">
      <header className="flex items-center gap-3 bg-grad-cool px-5 py-4 text-white">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-white/20">
          <MessageCircleQuestion size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{t("Asisten Lumelle", "Lumelle Assistant")}</p>
          <p className="text-[0.82rem] text-white/80">{t("Siap menjawab seputar aplikasi", "Ready to answer questions about the app")}</p>
        </div>
        {msgs.length > 1 && (
          <button className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/15" onClick={() => setMsgs((m) => m.slice(0, 1))} aria-label={t("Mulai ulang percakapan", "Restart the conversation")} title={t("Mulai ulang", "Restart")}>
            <RotateCcw size={17} />
          </button>
        )}
      </header>
      <div ref={box} className="scroll-soft flex-1 space-y-3 overflow-y-auto bg-paper/60 p-4" aria-live="polite">
        {msgs.map((m, i) =>
          m.role === "user" ? (
            <p key={i} className="ml-auto w-fit max-w-[85%] rounded-[18px] rounded-br-[4px] bg-ink px-4 py-2.5 text-[0.96rem] text-white">
              {m.text}
            </p>
          ) : (
            <div key={i} className="flex max-w-[92%] gap-2">
              <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-grad-cool text-white">
                <Sparkles size={13} />
              </span>
              <div>
                <p className="rounded-[18px] rounded-tl-[4px] bg-white px-4 py-2.5 text-[0.96rem] leading-relaxed whitespace-pre-line shadow-[var(--shadow-1)]">{m.text}</p>
                {!!m.related?.length && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.related.map((id) => {
                      const f = FAQS.find((x) => x.id === id);
                      return f ? (
                        <button key={id} onClick={() => onRelated(id)} className="rounded-full border border-iris/25 bg-iris-soft/60 px-3 py-1 text-left text-[0.8rem] font-semibold text-iris-deep hover:bg-iris-soft">
                          {f.q}
                        </button>
                      ) : null;
                    })}
                  </div>
                )}
              </div>
            </div>
          )
        )}
        {busy && (
          <div className="flex items-center gap-2 pl-9" aria-label={t("Asisten sedang mengetik", "The assistant is typing")}>
            {[0, 1, 2].map((d) => (
              <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-iris/60" style={{ animationDelay: `${d * 0.15}s` }} />
            ))}
          </div>
        )}
        {msgs.length === 1 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {SUGGEST.map(([id, en]) => t(id, en)).map((s) => (
              <button key={s} onClick={() => send(s)} className="rounded-full border border-line bg-white px-3 py-1.5 text-[0.86rem] font-medium hover:border-iris/40">
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
      <form
        className="flex gap-2 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void send(text);
        }}
      >
        <input className="input !min-h-[46px]" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("Tulis pertanyaanmu…", "Type your question…")} maxLength={400} aria-label={t("Pertanyaan", "Question")} />
        <button className="btn btn-cool btn-icon shrink-0" disabled={busy || text.trim().length < 2} aria-label={t("Kirim", "Send")}>
          <Send size={18} />
        </button>
      </form>
    </section>
  );
}
