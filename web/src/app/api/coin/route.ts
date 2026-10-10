import { NextResponse } from "next/server";
import { isAddress } from "viem";
import { kvJson, kvSet } from "@/lib/kv";

/** Registers a launched coin's dev vault + identity root so the score and the log can find them. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { token?: string; vaultId?: string; root?: string; pairAsset?: string; creator?: string; symbol?: string } | null;
  if (!b?.token || !isAddress(b.token) || !/^0x[0-9a-f]{64}$/i.test(b.vaultId ?? "") || !/^0x[0-9a-f]{64}$/i.test(b.root ?? "")) return NextResponse.json({ ok: false }, { status: 400 });
  await kvSet(`coin:${b.token.toLowerCase()}`, { vaultId: b.vaultId, root: b.root, pairAsset: b.pairAsset, creator: b.creator, at: Date.now() });
  const events = await kvJson<{ t: number; kind: string; text: string }[]>("watchtower:events", []);
  events.unshift({ t: Date.now(), kind: "LAUNCH", text: `$${(b.symbol ?? "coin").toUpperCase()} is live on robinhood chain. dev vault locked, identity root on chain.` });
  await kvSet("watchtower:events", events.slice(0, 80));
  return NextResponse.json({ ok: true });
}
