import { kv } from "@/lib/kv";

const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif" };

/** Serves an uploaded token image from KV. Immutable: an id never changes content. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const m = /^([0-9a-f]{18})\.(png|jpg|webp|gif)$/.exec(name);
  if (!m) return new Response("not found", { status: 404 });
  const data = await (await kv()).get(`img:${name}`);
  if (!data) return new Response("not found", { status: 404 });
  const bin = atob(data); const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, { headers: { "content-type": TYPES[m[2]], "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
}
