import "server-only";
import { SCHEMA_VERSION, SCHEMA_STATEMENTS, EXTRA_STATEMENTS } from "./schema";

// Semua tanggal "hari ini" mengikuti WIB (server Vercel & database memakai UTC).
process.env.TZ = "Asia/Jakarta";

type Row = Record<string, unknown>;
type Query = (text: string, params?: unknown[]) => Promise<Row[]>;

type Db = { query: Query; kind: "postgres" | "pglite" };

const g = globalThis as unknown as { __lumelleDb?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const postgres = (await import("postgres")).default;
    const sql = postgres(url, {
      prepare: false,
      max: 3,
      idle_timeout: 20,
      connect_timeout: 10,
      ssl: url.includes("localhost") ? false : "require",
      connection: { TimeZone: "Asia/Jakarta" },
    });
    // Neon gratis "tidur" setelah lama tidak dipakai; sambungan pertama kadang gagal saat database bangun.
    // Hanya kegagalan MENYAMBUNG yang dicoba ulang (query belum sempat jalan, jadi aman diulang).
    const CONNECT_ERR = /CONNECT_TIMEOUT|ECONNREFUSED|EAI_AGAIN/;
    const query: Query = async (text, params = []) => {
      for (let attempt = 0; ; attempt++) {
        try {
          return (await sql.unsafe(text, params as never[])) as unknown as Row[];
        } catch (e) {
          const code = String((e as { code?: string })?.code ?? (e as Error)?.message ?? "");
          if (attempt >= 2 || !CONNECT_ERR.test(code)) throw e;
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        }
      }
    };
    return { query, kind: "postgres" };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.VERCEL ? "/tmp/lumelle-pglite" : ".data/pglite";
  if (process.env.VERCEL) {
    console.warn(
      "[lumelle] DATABASE_URL belum diisi. Memakai database sementara di /tmp (data bisa hilang)."
    );
  }
  const { mkdirSync } = await import("node:fs");
  mkdirSync(dir, { recursive: true });
  const db = new PGlite(dir);
  await db.waitReady;
  await db.query("set time zone 'Asia/Jakarta'");
  const query: Query = async (text, params = []) => (await db.query(text, params)).rows as Row[];
  return { query, kind: "pglite" };
}

async function migrate(db: Db) {
  await db.query(
    "create table if not exists lumelle_meta (key text primary key, value text not null)"
  );
  const rows = await db.query("select value from lumelle_meta where key = 'schema'");
  // Perbaikan data lama: jsonb yang tersimpan sebagai teks JSON (mis. "[\"produk.lihat\"]") dibuka jadi array/objek.
  if (rows.length) {
    for (const [table, col] of [
      ["members", "perms"],
      ["shops", "site"],
      ["ai_cache", "value"],
    ]) {
      for (let i = 0; i < 2; i++) {
        await db
          .query(`update ${table} set ${col} = (${col} #>> '{}')::jsonb where jsonb_typeof(${col}) = 'string' and left(${col} #>> '{}', 1) in ('[', '{', '"')`)
          .catch(() => undefined);
      }
    }
  }
  // kolom tambahan tanpa menaikkan versi (data demo tidak dibuat ulang)
  const extra = async () => {
    for (const stmt of EXTRA_STATEMENTS) await db.query(stmt).catch(() => undefined);
  };
  await extra();
  if (rows[0]?.value === String(SCHEMA_VERSION)) return;
  for (const stmt of SCHEMA_STATEMENTS) await db.query(stmt);
  await extra();
  // Hanya satu proses yang "menang" menaikkan versi; dia yang menyiapkan data demo.
  const won = await db.query(
    `insert into lumelle_meta (key, value) values ('schema', $1)
     on conflict (key) do update set value = excluded.value where lumelle_meta.value <> excluded.value
     returning key`,
    [String(SCHEMA_VERSION)]
  );
  if (won.length && process.env.SEED_DEMO !== "false") {
    const { seedDemo } = await import("./seed");
    // Versi skema berubah: data demo lama dibuat ulang supaya sesuai fitur terbaru.
    await seedDemo(db.query, rows.length > 0);
  }
}

async function init(): Promise<Db> {
  const db = await connect();
  await migrate(db);
  return db;
}

export async function getDb(): Promise<Db> {
  if (!g.__lumelleDb) {
    g.__lumelleDb = init().catch((e) => {
      g.__lumelleDb = undefined;
      throw e;
    });
  }
  return g.__lumelleDb;
}

export async function q<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  const db = await getDb();
  return (await db.query(text, params)) as T[];
}

export async function one<T = Row>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}

export const newId = () => crypto.randomUUID();
