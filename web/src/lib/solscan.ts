/**
 * Exposure scan for a Solana wallet, run in the visitor's browser against a public node.
 * A Solana address IS the ed25519 public key, so the key is public from the first lamport received.
 * Reads the SOL balance and up to the latest 1,000 signatures; token balances are not read
 * (the public node refuses that query), which the result says plainly.
 */
const RPCS = ["https://solana-rpc.publicnode.com", "https://api.mainnet-beta.solana.com", "https://solana.api.onfinality.io/public", "https://public.rpc.solanavibestation.com", "https://solana.leorpc.com/?api_key=FREE", "https://endpoints.omniatech.io/v1/sol/mainnet/public"];
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function isSolanaAddress(a: string) {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a)) return false;
  let n = 0n;
  for (const c of a) n = n * 58n + BigInt(B58.indexOf(c));
  return n < 1n << 256n;
}

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const errs: string[] = [];
  for (const url of RPCS) {
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(12_000) });
      const j = await r.json();
      if (j.error) { errs.push(`${new URL(url).host}: ${String(j.error.message ?? "error").slice(0, 40)}`); continue; }
      return j.result as T;
    } catch (e) { errs.push(`${new URL(url).host}: ${e instanceof Error ? e.message.slice(0, 40) : "failed"}`); }
  }
  throw new Error(errs.join(" | "));
}

export type SolScan = { chain: "solana"; address: string; sol: number; solUsd: number; totalUsd: number; txs: number; txsCapped: boolean; firstSeen: number | null; ageDays: number; score: number; verdict: string };

export async function scanSolana(address: string): Promise<SolScan> {
  const [bal, sigs, price] = await Promise.all([
    rpc<{ value: number }>("getBalance", [address]),
    rpc<{ blockTime: number | null }[]>("getSignaturesForAddress", [address, { limit: 1000 }]),
    fetch("https://api.coinbase.com/v2/prices/SOL-USD/spot").then((r) => r.json()).then((j) => Number(j?.data?.amount) || 0).catch(() => 0),
  ]);
  const sol = bal.value / 1e9;
  const totalUsd = sol * price;
  const oldest = sigs.length ? sigs[sigs.length - 1].blockTime : null;
  const firstSeen = oldest ? oldest * 1000 : null;
  const ageDays = firstSeen ? (Date.now() - firstSeen) / 86400_000 : 0;
  // same heuristic as the EVM scanner: value 58 %, key age 18 %, activity 12 %; the token part (12 %) is not read here
  const v = Math.min(1, Math.log10(1 + totalUsd) / 6), a = Math.min(1, ageDays / 730), t = Math.min(1, Math.log10(1 + sigs.length) / 3);
  const score = sigs.length === 0 && sol === 0 ? 0 : Math.round(Math.min(99, 58 * v + 18 * a + 12 * t));
  return { chain: "solana", address, sol, solUsd: price, totalUsd, txs: sigs.length, txsCapped: sigs.length >= 1000, firstSeen, ageDays: Math.round(ageDays), score, verdict: sigs.length === 0 && sol === 0 ? "empty wallet" : score >= 70 ? "exposed" : score >= 35 ? "partly exposed" : "low exposure" };
}
