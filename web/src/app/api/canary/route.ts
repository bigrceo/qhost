import { NextResponse } from "next/server";
import { createPublicClient, http, formatEther, getAddress } from "viem";
import { CHAIN } from "@/lib/chain";
import { kvJson, kvSet } from "@/lib/kv";

export const revalidate = 0;

const CANARY = process.env.NEXT_PUBLIC_CANARY ?? "";

export async function GET() {
  if (!CANARY) return NextResponse.json({ configured: false, alive: true, balance: "0", nonce: 0, checkedAt: Date.now() });
  const client = createPublicClient({ transport: http(CHAIN.rpcUrl) });
  const addr = getAddress(CANARY);
  const [bal, nonce] = await Promise.all([
    client.getBalance({ address: addr }),
    client.getTransactionCount({ address: addr }),
  ]);
  const prev = await kvJson<{ max: string }>("canary:max", { max: "0" });
  const max = BigInt(prev.max) > bal ? BigInt(prev.max) : bal;
  if (max.toString() !== prev.max) await kvSet("canary:max", { max: max.toString() });
  const alive = nonce === 0 && bal >= max;
  return NextResponse.json({
    configured: true, address: addr, alive, nonce,
    balance: formatEther(bal), balanceWei: bal.toString(), checkedAt: Date.now(),
  }, { headers: { "cache-control": "no-store" } });
}
