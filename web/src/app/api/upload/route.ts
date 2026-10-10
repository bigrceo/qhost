import { NextResponse } from "next/server";
import { put } from "@vercel/blob";

/**
 * Upload de l'image d'un token, vers Vercel Blob (public).
 *
 * Le `logoURI` d'un token est une URL écrite on-chain au launch : il faut donc
 * un lien public et durable. Le navigateur recadre l'image en carré 512 px
 * avant l'envoi ; ici on ne fait que vérifier le type et la taille, puis on
 * range le fichier sous un nom aléatoire.
 */
const TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
const MAX_BYTES = 1_500_000;

export async function POST(req: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "Uploads are not configured." }, { status: 503 });
  }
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

  const blob = await put(`tokens/logo.${ext}`, file, {
    access: "public",
    contentType: file.type,
    addRandomSuffix: true,
  });
  // Le formulaire de launch limite le logoURI à 256 caractères : on reste dessous.
  if (blob.url.length > 256) return NextResponse.json({ error: "Stored URL is too long." }, { status: 500 });
  return NextResponse.json({ url: blob.url });
}
