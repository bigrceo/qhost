import { kv } from "@/lib/kv";

const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif" };

/** Serves an uploaded token image from KV. Immutable: an id never changes content. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const m = /^([0-9a-f]{18})\.(png|jpg|webp|gif)$/.exec(name);
  if (!m) return new Response("not found", { status: 404 });
  // An image never changes, so keep it at the edge: the database is read once per location, not once per view.
  const edge = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
  const key = new Request(`https://qhost.world/i/${name}`);
  const hit = edge ? await edge.match(key).catch(() => undefined) : undefined;
  if (hit) return hit;
  let data: string | null;
  try { data = await (await kv()).get(`img:${name}`); } catch { return new Response("image store unavailable", { status: 503, headers: { "cache-control": "no-store" } }); }
  if (!data) return new Response("not found", { status: 404 });
  const bin = atob(data); const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const res = new Response(bytes, { headers: { "content-type": TYPES[m[2]], "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
  if (edge) await edge.put(key, res.clone()).catch(() => {});
  return res;
}
