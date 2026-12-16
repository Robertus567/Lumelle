"use client";
import { useT } from "@/components/common/Lang";
import { useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import { aiWeeklyAdvice, type Advice } from "@/lib/actions/ai";
import { AiSource, YarnLoader } from "@/components/ui";

export function WeeklyAdvice() {
  const t = useT();
  const [res, setRes] = useState<{ data: Advice; source: "ai" | "cache" | "hemat"; note?: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <section className="card overflow-hidden">
      <div className="bg-grad-cool p-6 text-white">
        <p className="flex items-center gap-2 text-[0.9375rem] font-semibold text-white/85"><Sparkles size={17} />{t(" Pendamping mingguan", " Weekly companion")}</p>
        <h2 className="mt-2 font-display text-[1.5rem] leading-tight font-semibold">{res ? res.data.headline : t("Apa yang paling penting minggu ini?", "What matters most this week?")}</h2>
      </div>
      <div className="p-6">
        {res ? (
          <>
            <ul className="grid gap-4">
              {res.data.tips.map((t, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-iris-soft text-[0.85rem] font-bold text-iris-deep">{i + 1}</span>
                  <div>
                    <p className="font-semibold">{t.title}</p>
                    <p className="mt-0.5 text-ink-2">{t.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-5"><AiSource source={res.source} note={res.note} /></div>
          </>
        ) : (
          <>
            <p className="text-ink-2">{t("AI membaca angka tokomu (bukan data pembeli) lalu memberi maksimal tiga saran. Jawabannya disimpan sepekan supaya hemat kuota.", "AI reads your shop numbers (not buyer data) and gives at most three suggestions. The answer is kept for a week to save quota.")}</p>
            <button className="btn btn-cool mt-5 w-full" disabled={pending} onClick={() => start(async () => { try { setRes(await aiWeeklyAdvice()); } catch { setRes({ data: { headline: t("Saran belum bisa dimuat", "Suggestions can't be loaded yet"), tips: [{ title: t("Coba lagi sebentar lagi", "Try again in a moment"), body: t("Koneksi ke asisten sedang terganggu. Data tokomu aman.", "The connection to the assistant is having trouble. Your shop data is safe.") }] }, source: "hemat" }); } })}>
              {pending ? <YarnLoader /> : <><Sparkles size={18} />{t(" Minta saran minggu ini", " Get this week's suggestions")}</>}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
