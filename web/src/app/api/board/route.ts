import { NextResponse } from "next/server";
import { isSolanaAddress, scanSolana } from "@/lib/solscan";
import { kvJson, kvSet } from "@/lib/kv";

export const revalidate = 0;
type Row = { address: string; score: number; usd: number; sol: number; t: number };
const KEY = "board:sol:v1";

export async function GET() {
  const rows = await kvJson<Row[]>(KEY, []);
  return NextResponse.json({ rows }, { headers: { "cache-control": "public, max-age=20" } });
}

/** Opt-in only: a visitor adds a wallet they just scanned. The server re-scans it, so a score can't be faked. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { address?: string } | null;
  const address = (b?.address ?? "").trim();
  if (!isSolanaAddress(address)) return NextResponse.json({ ok: false, error: "Not a Solana address." }, { status: 400 });
  try {
    const s = await scanSolana(address);
    const rows = (await kvJson<Row[]>(KEY, [])).filter((r) => r.address !== address);
    rows.push({ address, score: s.score, usd: Math.round(s.totalUsd), sol: s.sol, t: Date.now() });
    rows.sort((a, b) => b.usd - a.usd);
    await kvSet(KEY, rows.slice(0, 100));
    return NextResponse.json({ ok: true, rank: rows.findIndex((r) => r.address === address) + 1 });
  } catch (e) {
    return NextResponse.json({ ok: false, error: "The Solana node did not answer. Try again.", detail: e instanceof Error ? e.message.slice(0, 600) : "" }, { status: 503 });
  }
}
