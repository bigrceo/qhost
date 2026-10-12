import { NextResponse } from "next/server";
import { createPublicClient, formatEther, http } from "viem";
import { mainnet } from "viem/chains";
import { serverClient } from "@/lib/qrpc";
import { kvJson, kvSet } from "@/lib/kv";
import { BOUNTY } from "@/lib/bounty";

export const revalidate = 0;

type Reading = { balance: string; ethereum: string; robinhood: string; nonce: number; claimed: boolean; checkedAt: number };

// the same address exists on every EVM chain: the pot is read on both
const eth = createPublicClient({ chain: mainnet, transport: http("https://ethereum-rpc.publicnode.com") });

export async function GET() {
  try {
    const client = serverClient();
    const [rh, rhNonce, main, mainNonce] = await Promise.all([
      client.getBalance({ address: BOUNTY.address }),
      client.getTransactionCount({ address: BOUNTY.address }),
      eth.getBalance({ address: BOUNTY.address }),
      eth.getTransactionCount({ address: BOUNTY.address }),
    ]);
    const nonce = rhNonce + mainNonce;
    // the wallet can only move if someone signs for it
    const out: Reading = { balance: formatEther(rh + main), ethereum: formatEther(main), robinhood: formatEther(rh), nonce, claimed: nonce > 0, checkedAt: Date.now() };
    const last = await kvJson<Reading | null>("bounty:last", null);
    if (!last || Date.now() - last.checkedAt > 300_000) await kvSet("bounty:last", out).catch(() => {});
    return NextResponse.json(out, { headers: { "cache-control": "no-store" } });
  } catch {
    // the chain did not answer: serve the last confirmed reading rather than an error
    const last = await kvJson<Reading | null>("bounty:last", null);
    return NextResponse.json(last ?? { balance: "0", ethereum: "0", robinhood: "0", nonce: 0, claimed: false, checkedAt: 0 }, { headers: { "cache-control": "no-store" } });
  }
}
