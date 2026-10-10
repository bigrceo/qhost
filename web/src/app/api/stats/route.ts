import { NextResponse } from "next/server";
import { kvJson } from "@/lib/kv";

export const revalidate = 0;
export async function GET() {
  const scanned = await kvJson<number>("stats:scanned", 0);
  return NextResponse.json({ scanned }, { headers: { "cache-control": "no-store" } });
}
