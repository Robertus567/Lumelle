import "server-only";
import { createHash } from "node:crypto";
import { one, q } from "./db";
import { isoDate } from "./format";

/**
 * Pembungkus Gemini API yang hemat:
 * 1. Cache: input yang sama tidak pernah dikirim dua kali.
 * 2. Kuota harian per toko (AI_DAILY_LIMIT).
 * 3. Satu panggilan = satu jawaban JSON terstruktur (responseSchema).
 * 4. Thinking dimatikan & output dibatasi supaya token tidak bocor.
 * 5. Jika kuota Google habis / error, pindah ke model cadangan, lalu ke Mode Hemat (fallback lokal).
 */

export type AiResult<T> =
  | { ok: true; data: T; source: "ai" | "cache"; model?: string }
  | { ok: false; reason: "no-key" | "quota" | "limit" | "error"; message: string };

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

/** Urutan model: yang paling hemat dulu, lalu cadangan jika sibuk/habis kuota. */
const DEFAULT_MODELS = "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-flash-lite-latest,gemini-3.5-flash";

const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT || 25);

const models = (kind: "text" | "vision") =>
  (kind === "vision"
    ? process.env.GEMINI_VISION_MODELS || DEFAULT_MODELS
    : process.env.GEMINI_MODELS || DEFAULT_MODELS
  )
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export function aiEnabled() {
  return !!process.env.GEMINI_API_KEY;
}

export async function aiUsageToday(shopId: string) {
  const row = await one<{ count: number }>("select count from ai_usage where shop_id = $1 and day = $2", [
    shopId,
    isoDate(new Date()),
  ]);
  return { used: row?.count ?? 0, limit: DAILY_LIMIT };
}

export async function bump(shopId: string) {
  await q(
    `insert into ai_usage (shop_id, day, count) values ($1, $2, 1)
     on conflict (shop_id, day) do update set count = ai_usage.count + 1`,
    [shopId, isoDate(new Date())]
  );
}

async function callModel(model: string, body: Record<string, unknown>) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25_000),
  });
  const json = (await res.json().catch(() => ({}))) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    error?: { message?: string };
  };
  return { status: res.status, json };
}

export async function askGemini<T>(opts: {
  shopId: string;
  feature: string;
  system: string;
  parts: Part[];
  schema: Record<string, unknown>;
  kind?: "text" | "vision";
  maxTokens?: number;
  cacheKeyExtra?: string;
  dailyLimit?: number;
  temperature?: number;
}): Promise<AiResult<T>> {
  if (!aiEnabled()) return { ok: false, reason: "no-key", message: "Kunci AI belum dipasang. Memakai Mode Hemat." };

  const hash = createHash("sha256");
  hash.update(opts.feature + "|" + (opts.cacheKeyExtra ?? ""));
  for (const p of opts.parts) hash.update("text" in p ? p.text : p.inlineData.data);
  const key = opts.feature + ":" + hash.digest("hex");

  const cached = await one<{ value: T }>("select value from ai_cache where key = $1", [key]);
  if (cached) {
    let v: unknown = cached.value;
    for (let i = 0; i < 3 && typeof v === "string"; i++) {
      try {
        v = JSON.parse(v);
      } catch {
        break;
      }
    }
    return { ok: true, data: v as T, source: "cache" };
  }

  const usage = await aiUsageToday(opts.shopId);
  const limit = opts.dailyLimit ?? usage.limit;
  if (usage.used >= limit) {
    return { ok: false, reason: "limit", message: `Jatah AI hari ini (${limit}x) sudah terpakai. Coba lagi besok.` };
  }

  const kind = opts.kind ?? "text";
  const baseConfig: Record<string, unknown> = {
    responseMimeType: "application/json",
    responseSchema: opts.schema,
    temperature: opts.temperature ?? 0.4,
    maxOutputTokens: opts.maxTokens ?? 700,
  };
  // Thinking dimatikan/diminimalkan supaya hemat token. Model 2.5 memakai thinkingBudget, model 3.x memakai thinkingLevel.
  const optionalFor = (model: string): Record<string, unknown> => {
    const o: Record<string, unknown> = {
      thinkingConfig: /gemini-2\.5/.test(model) ? { thinkingBudget: 0 } : { thinkingLevel: "minimal" },
    };
    if (kind === "vision") o.mediaResolution = "MEDIA_RESOLUTION_LOW";
    return o;
  };

  let lastErr = "";
  for (const model of models(kind)) {
    for (const withOptional of [true, false]) {
      const body = {
        systemInstruction: { parts: [{ text: opts.system }] },
        contents: [{ role: "user", parts: opts.parts }],
        generationConfig: withOptional ? { ...baseConfig, ...optionalFor(model) } : baseConfig,
      };
      let r: Awaited<ReturnType<typeof callModel>>;
      try {
        r = await callModel(model, body);
      } catch (e) {
        lastErr = e instanceof Error ? e.message : "timeout";
        break;
      }
      if (r.status === 400 && withOptional) continue; // model tidak mendukung opsi hemat -> coba tanpa
      if (r.status === 429 || r.status === 404 || r.status >= 500 || r.status === 400) {
        lastErr = r.json.error?.message || `HTTP ${r.status}`;
        break; // pindah ke model cadangan
      }
      if (r.status !== 200) {
        lastErr = r.json.error?.message || `HTTP ${r.status}`;
        break;
      }
      await bump(opts.shopId);
      const text = r.json.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("") ?? "";
      try {
        const data = JSON.parse(text) as T;
        await q("insert into ai_cache (key, value) values ($1, $2::text::jsonb) on conflict (key) do nothing", [
          key,
          JSON.stringify(data),
        ]);
        return { ok: true, data, source: "ai", model };
      } catch {
        lastErr = "Jawaban AI tidak terbaca";
        break;
      }
    }
  }
  const quota = /quota|rate|exhausted|429/i.test(lastErr);
  return {
    ok: false,
    reason: quota ? "quota" : "error",
    message: quota
      ? "Kuota AI gratis sedang penuh. Memakai Mode Hemat dulu."
      : "AI sedang tidak bisa dihubungi. Memakai Mode Hemat dulu.",
  };
}

export const S = {
  obj: (properties: Record<string, unknown>, required?: string[]) => ({
    type: "OBJECT",
    properties,
    required: required ?? Object.keys(properties),
  }),
  str: (description?: string) => ({ type: "STRING", ...(description ? { description } : {}) }),
  num: (description?: string) => ({ type: "NUMBER", ...(description ? { description } : {}) }),
  int: (description?: string) => ({ type: "INTEGER", ...(description ? { description } : {}) }),
  arr: (items: unknown) => ({ type: "ARRAY", items }),
  enum: (values: string[]) => ({ type: "STRING", enum: values }),
};
