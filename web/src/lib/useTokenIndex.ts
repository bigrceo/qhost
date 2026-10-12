"use client";

import { useQuery } from "@tanstack/react-query";
import { createPublicClient, http, parseAbiItem } from "viem";
import { CHAIN, KARAT, V4 } from "./chain";

/**
 * A coin's holders and trades, rebuilt from its Transfer and Swap logs.
 *
 * This runs in the visitor's browser. The chain's RPC rate-limits datacenter
 * addresses hard (the server route failed for everyone) but serves browsers fine,
 * and it accepts 10,000,000 blocks per eth_getLogs, so the whole history of a coin
 * is two requests per event. The list is complete, not a sliding window.
 */
export type IndexedHolder = { address: string; balance: string };
export type IndexedTrade = { block: string; hash: string; amount0: string; amount1: string };
export type TokenIndex = { ok: boolean; reason?: string; holders: IndexedHolder[]; holderCount: number; trades: IndexedTrade[]; tradeCount: number };

const EMPTY: TokenIndex = { ok: false, holders: [], holderCount: 0, trades: [], tradeCount: 0 };
const TRANSFER = parseAbiItem("event Transfer(address indexed from, address indexed to, uint256 value)");
const SWAP = parseAbiItem("event Swap(bytes32 indexed id, address indexed sender, int128 amount0, int128 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick, uint24 fee)");
const POOL_ID = [parseAbiItem("function poolIdOf(address) view returns (bytes32)")] as const;
const CHUNK = 9_500_000n;
const ZERO = "0x0000000000000000000000000000000000000000";
const NO_POOL = `0x${"0".repeat(64)}`;
const client = createPublicClient({ transport: http(CHAIN.rpcUrl, { retryCount: 2, retryDelay: 500, timeout: 20_000 }) });

async function build(token: `0x${string}`): Promise<TokenIndex> {
  const start = BigInt(process.env.NEXT_PUBLIC_DEPLOY_BLOCK ?? "0");
  if (!KARAT.launchpad || start === 0n) return { ...EMPTY, reason: "not configured" };
  const [head, poolId] = await Promise.all([
    client.getBlockNumber(),
    client.readContract({ address: KARAT.launchpad as `0x${string}`, abi: POOL_ID, functionName: "poolIdOf", args: [token] }),
  ]);
  const balances = new Map<string, bigint>();
  const bump = (who: string, d: bigint) => { if (who !== ZERO) balances.set(who, (balances.get(who) ?? 0n) + d); };
  const trades: IndexedTrade[] = [];
  for (let from = start; from <= head; from += CHUNK) {
    const to = from + CHUNK - 1n > head ? head : from + CHUNK - 1n;
    const [transfers, swaps] = await Promise.all([
      client.getLogs({ address: token, event: TRANSFER, fromBlock: from, toBlock: to }),
      poolId !== NO_POOL ? client.getLogs({ address: V4.poolManager as `0x${string}`, event: SWAP, args: { id: poolId }, fromBlock: from, toBlock: to }) : Promise.resolve([]),
    ]);
    for (const l of transfers) { bump(l.args.from!.toLowerCase(), -l.args.value!); bump(l.args.to!.toLowerCase(), l.args.value!); }
    for (const l of swaps) trades.push({ block: String(l.blockNumber), hash: l.transactionHash!, amount0: String(l.args.amount0), amount1: String(l.args.amount1) });
  }
  const positive = [...balances.entries()].filter(([, v]) => v > 0n);
  const holders = positive.sort((a, b) => (b[1] > a[1] ? 1 : b[1] < a[1] ? -1 : 0)).slice(0, 100).map(([address, balance]) => ({ address, balance: String(balance) }));
  return { ok: true, holders, holderCount: positive.length, trades: trades.reverse().slice(0, 50), tradeCount: trades.length };
}

export function useTokenIndex(token?: string) {
  const q = useQuery({
    queryKey: ["token-index", token],
    enabled: !!token,
    refetchInterval: 45_000,
    staleTime: 30_000,
    retry: 1,
    queryFn: async (): Promise<TokenIndex> => {
      try { return await build(token as `0x${string}`); }
      catch (e) { return { ...EMPTY, reason: e instanceof Error ? e.message.split("\n")[0] : "unavailable" }; }
    },
  });
  return { index: q.data ?? EMPTY, isLoading: q.isLoading };
}
