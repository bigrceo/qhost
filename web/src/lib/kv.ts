/**
 * Tiny key-value layer over Cloudflare D1 (binding DB, table kv), with an in-memory
 * map in local dev. D1 is used instead of Workers KV because KV's free tier allows
 * only 1,000 writes a day for the whole account, which real traffic burned through.
 */
type KVLike = { get(k: string): Promise<string | null>; put(k: string, v: string): Promise<void>; delete(k: string): Promise<void>; list(o: { prefix: string }): Promise<{ keys: { name: string }[] }> };
type D1 = { prepare(q: string): { bind(...a: unknown[]): { first<T = unknown>(): Promise<T | null>; run(): Promise<unknown>; all<T = unknown>(): Promise<{ results: T[] }> } } };

const mem = new Map<string, string>();
const memKV: KVLike = {
  async get(k) { return mem.get(k) ?? null; },
  async put(k, v) { mem.set(k, v); },
  async delete(k) { mem.delete(k); },
  async list({ prefix }) { return { keys: [...mem.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })) }; },
};

const d1KV = (db: D1): KVLike => ({
  async get(k) { const r = await db.prepare("SELECT v FROM kv WHERE k = ?").bind(k).first<{ v: string }>(); return r?.v ?? null; },
  async put(k, v) { await db.prepare("INSERT INTO kv (k, v, t) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, t = excluded.t").bind(k, v, Date.now()).run(); },
  async delete(k) { await db.prepare("DELETE FROM kv WHERE k = ?").bind(k).run(); },
  async list({ prefix }) { const r = await db.prepare("SELECT k FROM kv WHERE k LIKE ? LIMIT 1000").bind(prefix.replace(/[%_]/g, "") + "%").all<{ k: string }>(); return { keys: r.results.map((x) => ({ name: x.k })) }; },
});

export async function kv(): Promise<KVLike> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const env = getCloudflareContext()?.env as unknown as { DB?: D1 } | undefined;
    if (env?.DB) return d1KV(env.DB);
  } catch { /* not on cloudflare */ }
  return memKV;
}

export async function kvJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const s = await (await kv()).get(key);
    if (!s) return fallback;
    return JSON.parse(s) as T;
  } catch { return fallback; }
}
export async function kvSet(key: string, value: unknown) {
  await (await kv()).put(key, JSON.stringify(value));
}
export async function kvIncr(key: string, by = 1) {
  const n = (await kvJson<number>(key, 0)) + by;
  await kvSet(key, n);
  return n;
}
