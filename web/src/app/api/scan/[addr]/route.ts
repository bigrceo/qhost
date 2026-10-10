import { NextResponse } from "next/server";
import { createPublicClient, http, fallback, formatEther, isAddress, getAddress } from "viem";
import { CHAIN } from "@/lib/chain";
import { ETH_USD, PAIR_ASSETS } from "@/lib/pairAssets";
import { kvIncr } from "@/lib/kv";

export const revalidate = 0;

const BS = `${CHAIN.explorer}/api/v2`;
const ERC20 = [{ type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ name: "a", type: "address" }], outputs: [{ type: "uint256" }] }] as const;

async function bs<T>(path: string): Promise<T | null> {
  try {
    const r = await fetch(`${BS}${path}`, { signal: AbortSignal.timeout(8000), headers: { accept: "application/json" } });
    if (!r.ok) return null;
    return (await r.json()) as T;
  } catch { return null; }
}

/**
 * Exposure heuristic, 0–99. Weights: value 58 %, key age 18 %, activity 12 %, token count 12 %.
 * Inputs are capped so one big number can't run away.
 */
function score(usd: number, ageDays: number, txs: number, tokens: number, keyPublic: boolean) {
  const v = Math.min(1, Math.log10(1 + usd) / 6);        // $1M → 1
  const a = Math.min(1, ageDays / 730);                   // 2 years → 1
  const t = Math.min(1, Math.log10(1 + txs) / 3);         // 1000 txs → 1
  const k = Math.min(1, tokens / 8);
  let s = 58 * v + 18 * a + 12 * t + 12 * k;
  if (!keyPublic) s *= 0.55; // never signed: the public key is not on chain yet
  return Math.round(Math.min(99, s));
}

export async function GET(_: Request, { params }: { params: Promise<{ addr: string }> }) {
  const { addr } = await params;
  if (!isAddress(addr)) return NextResponse.json({ error: "Not a Robinhood Chain address." }, { status: 400 });
  const address = getAddress(addr);
  // one batched JSON-RPC request per endpoint, two endpoints: a busy RPC can't take the scan down
  const opts = { batch: { wait: 12 }, retryCount: 2, retryDelay: 250, timeout: 12_000 } as const;
  const client = createPublicClient({ transport: fallback([http("https://robinhood-rpc.publicnode.com", opts), http(CHAIN.rpcUrl, opts)]) });
  try {
  const [bal, nonce, code, info, txs] = await Promise.all([
    client.getBalance({ address }),
    client.getTransactionCount({ address }),
    client.getCode({ address }),
    bs<{ creation_tx_hash?: string; is_contract?: boolean }>(`/addresses/${address}`),
    bs<{ items: { timestamp: string; hash: string; from: { hash: string } }[] }>(`/addresses/${address}/transactions?filter=from`),
  ]);
  const isContract = !!code && code !== "0x";

  // tokenized stocks and other pair assets held at the address
  const held = (await Promise.all(PAIR_ASSETS.map(async (a) => {
    try {
      const raw = await client.readContract({ address: a.address as `0x${string}`, abi: ERC20, functionName: "balanceOf", args: [address] });
      const amount = Number(raw) / 10 ** a.decimals;
      return amount > 0 ? { symbol: a.symbol, address: a.address, amount, usd: amount * a.priceUsd } : null;
    } catch { return null; }
  }))).filter(Boolean) as { symbol: string; address: string; amount: number; usd: number }[];

  const eth = Number(formatEther(bal));
  const ethUsd = eth * ETH_USD;
  const tokensUsd = held.reduce((s, h) => s + h.usd, 0);
  const items = txs?.items ?? [];
  const oldest = items.length ? items[items.length - 1].timestamp : null;
  const firstSigned = oldest ? Date.parse(oldest) : null;
  const ageDays = firstSigned ? (Date.now() - firstSigned) / 86400_000 : 0;
  const keyPublic = nonce > 0;
  const s = isContract ? 0 : score(ethUsd + tokensUsd, ageDays, nonce, held.length, keyPublic);

  const n = await kvIncr("stats:scanned").catch(() => 0);
  return NextResponse.json({
    address, isContract, eth, ethUsd, held, tokensUsd, totalUsd: ethUsd + tokensUsd,
    nonce, keyPublic, firstSigned, ageDays: Math.round(ageDays), txSample: items.length,
    creationTx: info?.creation_tx_hash ?? null, score: s, scanned: n,
    verdict: isContract ? "contract" : !keyPublic ? "key not yet public" : s >= 70 ? "exposed" : s >= 35 ? "partly exposed" : "low exposure",
  }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "The chain did not answer in time. Try again in a few seconds." }, { status: 503 });
  }
}
