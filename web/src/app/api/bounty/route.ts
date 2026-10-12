import { NextResponse } from "next/server";
import { formatEther } from "viem";
import { serverClient } from "@/lib/qrpc";
import { kvJson, kvSet } from "@/lib/kv";
import { BOUNTY } from "@/lib/bounty";

export const revalidate = 0;

type Reading = { balance: string; nonce: number; claimed: boolean; checkedAt: number };

export async function GET() {
  try {
    const client = serverClient();
    const [bal, nonce] = await Promise.all([
      client.getBalance({ address: BOUNTY.address }),
      client.getTransactionCount({ address: BOUNTY.address }),
    ]);
    // the wallet can only move if someone signs for it
    const out: Reading = { balance: formatEther(bal), nonce, claimed: nonce > 0, checkedAt: Date.now() };
    const last = await kvJson<Reading | null>("bounty:last", null);
    if (!last || Date.now() - last.checkedAt > 300_000) await kvSet("bounty:last", out).catch(() => {});
    return NextResponse.json(out, { headers: { "cache-control": "no-store" } });
  } catch {
    // the chain did not answer: serve the last confirmed reading rather than an error
    const last = await kvJson<Reading | null>("bounty:last", null);
    return NextResponse.json(last ?? { balance: "0", nonce: 0, claimed: false, checkedAt: 0 }, { headers: { "cache-control": "no-store" } });
  }
}
