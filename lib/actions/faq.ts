"use server";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { askGemini, aiUsageToday, bump, S } from "../gemini";
import { APP_BRIEF, FAQS, localAnswer } from "../kb";

export type FaqTurn = { role: "user" | "bot"; text: string };
export type FaqReply = { answer: string; related: string[]; source: "ai" | "cache" | "hemat" };

const GLOBAL_LIMIT = Number(process.env.FAQ_DAILY_LIMIT || 400);
const PER_VISITOR = 30;

/**
 * Asisten FAQ publik. Selalu mengembalikan jawaban yang enak dibaca:
 * kalau AI tidak tersedia, kuota habis, atau terjadi gangguan, jawaban diambil dari basis pengetahuan lokal.
 */
export async function askFaq(question: string, history: FaqTurn[] = []): Promise<FaqReply> {
  const qText = String(question ?? "").trim().slice(0, 400);
  if (qText.length < 2) return { answer: "Tulis pertanyaanmu dulu ya, misalnya: “Bagaimana cara membuat website toko?”", related: ["website", "daftar"], source: "hemat" };
  const fallback = (): FaqReply => ({ ...localAnswer(qText), source: "hemat" });
  try {
    const h = await headers();
    const ip = (h.get("x-forwarded-for") ?? "local").split(",")[0].trim();
    const visitor = "faq-ip:" + createHash("sha256").update(ip).digest("hex").slice(0, 16);
    const mine = await aiUsageToday(visitor);
    if (mine.used >= PER_VISITOR) return fallback();

    const past = history
      .slice(-4)
      .map((t) => `${t.role === "user" ? "Pengunjung" : "Asisten"}: ${String(t.text).slice(0, 300)}`)
      .join("\n");
    const faqText = FAQS.map((f) => `[${f.id}] T: ${f.q}\nJ: ${f.a}`).join("\n");
    const r = await askGemini<{ answer: string; related: string[] }>({
      shopId: "faq-public",
      feature: "faq",
      dailyLimit: GLOBAL_LIMIT,
      temperature: 0.5,
      system: `Kamu adalah asisten ramah di situs Lumelle. Jawab pertanyaan pengunjung tentang aplikasi Lumelle dalam Bahasa Indonesia yang sederhana, hangat, dan jelas untuk orang awam (boleh menyapa dengan "kamu"). Pakai HANYA fakta di bawah. Jika ditanya hal di luar Lumelle, jawab singkat dengan sopan lalu arahkan kembali ke topik Lumelle. Jika fitur yang ditanya tidak ada, katakan terus terang bahwa belum ada. Jangan mengarang fitur, harga, atau kontak. Jawaban 2–5 kalimat, boleh berupa langkah bernomor singkat bila menjelaskan cara. Tanpa emoji, tanpa markdown tebal. related berisi 0–3 id FAQ yang relevan dari daftar.

FAKTA APLIKASI:
${APP_BRIEF}

DAFTAR FAQ:
${faqText}`,
      parts: [{ text: (past ? `Percakapan sebelumnya:\n${past}\n\n` : "") + `Pertanyaan: ${qText}` }],
      schema: S.obj({ answer: S.str(), related: S.arr(S.str()) }),
      maxTokens: 500,
      cacheKeyExtra: past,
    });
    if (!r.ok || !r.data?.answer) return fallback();
    if (r.source === "ai") await bump(visitor);
    const ids = new Set(FAQS.map((f) => f.id));
    return {
      answer: r.data.answer.replace(/\*\*/g, "").trim(),
      related: (Array.isArray(r.data.related) ? r.data.related : []).filter((x) => ids.has(x)).slice(0, 3),
      source: r.source,
    };
  } catch {
    return fallback();
  }
}
