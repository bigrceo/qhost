import { NextResponse } from "next/server";
import { formatEther, getAddress } from "viem";
import { serverClient } from "@/lib/qrpc";
import { kvJson, kvSet } from "@/lib/kv";

export const revalidate = 0;

const CANARY = process.env.NEXT_PUBLIC_CANARY ?? "";

export async function GET() {
  if (!CANARY) return NextResponse.json({ configured: false, alive: true, balance: "0", nonce: 0, checkedAt: Date.now() });
  const client = serverClient();
  const addr = getAddress(CANARY);
  try {
  const [bal, nonce] = await Promise.all([
    client.getBalance({ address: addr }),
    client.getTransactionCount({ address: addr }),
  ]);
  const prev = await kvJson<{ max: string }>("canary:max", { max: "0" });
  const max = BigInt(prev.max) > bal ? BigInt(prev.max) : bal;
  if (max.toString() !== prev.max) await kvSet("canary:max", { max: max.toString() });
  const alive = nonce === 0 && bal >= max;
  const out = { configured: true, address: addr, alive, nonce, balance: formatEther(bal), balanceWei: bal.toString(), checkedAt: Date.now() };
  // refresh the stored reading at most every five minutes
  const last = await kvJson<{ checkedAt?: number } | null>("canary:last", null);
  if (!last || Date.now() - (last.checkedAt ?? 0) > 300_000) await kvSet("canary:last", out).catch(() => {});
  return NextResponse.json(out, { headers: { "cache-control": "no-store" } });
  } catch {
    // the chain did not answer: serve the last confirmed reading rather than an error
    const last = await kvJson<Record<string, unknown> | null>("canary:last", null);
    return NextResponse.json(last ?? { configured: true, address: addr, alive: true, nonce: 0, balance: "0", balanceWei: "0", checkedAt: 0 }, { headers: { "cache-control": "no-store" } });
  }
}
