import { NextResponse } from "next/server";
import { kvJson, kvSet } from "@/lib/kv";

/** Site events (launches, vaults, sweeps, scans) appended to the watchtower log. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { kind?: string; text?: string } | null;
  const kinds = ["ALRT", "VAULT", "LAUNCH", "SWEEP"];
  if (!b || !b.text || !kinds.includes(b.kind ?? "")) return NextResponse.json({ ok: false }, { status: 400 });
  const text = String(b.text).slice(0, 160).toLowerCase();
  const events = await kvJson<{ t: number; kind: string; text: string }[]>("watchtower:events", []);
  events.unshift({ t: Date.now(), kind: b.kind!, text });
  await kvSet("watchtower:events", events.slice(0, 80));
  return NextResponse.json({ ok: true });
}
