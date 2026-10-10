/**
 * Tiny key-value layer: Cloudflare KV in production (binding QKV),
 * an in-memory map in local dev so nothing breaks without wrangler.
 */
type KVLike = { get(k: string): Promise<string | null>; put(k: string, v: string): Promise<void>; delete(k: string): Promise<void>; list(o: { prefix: string }): Promise<{ keys: { name: string }[] }> };

const mem = new Map<string, string>();
const memKV: KVLike = {
  async get(k) { return mem.get(k) ?? null; },
  async put(k, v) { mem.set(k, v); },
  async delete(k) { mem.delete(k); },
  async list({ prefix }) { return { keys: [...mem.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })) }; },
};

export async function kv(): Promise<KVLike> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const ctx = getCloudflareContext();
    const env = ctx?.env as unknown as { QKV?: KVLike } | undefined;
    if (env?.QKV) return env.QKV;
  } catch { /* not on cloudflare */ }
  return memKV;
}

export async function kvJson<T>(key: string, fallback: T): Promise<T> {
  const s = await (await kv()).get(key);
  if (!s) return fallback;
  try { return JSON.parse(s) as T; } catch { return fallback; }
}
export async function kvSet(key: string, value: unknown) {
  await (await kv()).put(key, JSON.stringify(value));
}
export async function kvIncr(key: string, by = 1) {
  const n = (await kvJson<number>(key, 0)) + by;
  await kvSet(key, n);
  return n;
}
