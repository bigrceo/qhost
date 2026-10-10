import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";

/**
 * Token image upload. The browser crops to a 512 px square first; here we check
 * type and size, store the bytes in Cloudflare KV, and return a public URL
 * served by /i/<id>.<ext>. That URL is what gets written on chain at launch.
 */
const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };
const MAX_BYTES = 1_500_000;

function b64(bytes: Uint8Array) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function POST(req: Request) {
  let file: File | null = null;
  try {
    const form = await req.formData();
    const f = form.get("file");
    file = f instanceof File ? f : null;
  } catch {
    return NextResponse.json({ error: "Send the image as form data." }, { status: 400 });
  }
  if (!file) return NextResponse.json({ error: "No image received." }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return NextResponse.json({ error: "PNG, JPEG, WebP or GIF only." }, { status: 415 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Image is over 1.5 MB." }, { status: 413 });
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const id = Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(16).padStart(2, "0")).join("");
    await (await kv()).put(`img:${id}.${ext}`, b64(bytes));
    const origin = process.env.NEXT_PUBLIC_DOMAIN ? `https://${process.env.NEXT_PUBLIC_DOMAIN}` : new URL(req.url).origin;
    return NextResponse.json({ url: `${origin}/i/${id}.${ext}` });
  } catch {
    return NextResponse.json({ error: "Could not store the image. Try again." }, { status: 500 });
  }
}
