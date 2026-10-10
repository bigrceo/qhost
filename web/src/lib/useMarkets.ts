"use client";

import { useReadContract } from "wagmi";
import { KaratLensAbi } from "./abi";
import { KARAT, UNCONFIGURED } from "./chain";
import { pairAsset } from "./pairAssets";
import { toNumber } from "./reward";

/** Ce que le lens renvoie pour un marché, tel quel. */
export type Market = {
  token: `0x${string}`;
  pairAsset: `0x${string}`;
  creator: `0x${string}`;
  name: string;
  symbol: string;
  logoURI: string;
  feePips: number;
  currentFeePips: number;
  creatorSharePips: number;
  tokenIs0: boolean;
  sqrtPriceX96: bigint;
  tick: number;
  openingTick: number;
  tickCap: number;
  curveProgressBps: number;
  launchedAt: bigint;
  graduatedAt: bigint;
  swaps: number;
  quoteVolume: bigint;
  eligibleSupply: bigint;
  totalRewardsReceived: bigint;
  maxBuyNow: bigint;
  guardEndsAt: bigint;
};

const lens = KARAT.lens as `0x${string}`;

/** Les marchés, du plus récent au plus ancien. */
export function useMarkets(limit = 60) {
  const q = useReadContract({
    address: lens,
    abi: KaratLensAbi,
    functionName: "markets",
    args: [0n, BigInt(limit)],
    query: { enabled: !UNCONFIGURED, refetchInterval: 12_000 },
  });
  return { markets: (q.data as Market[] | undefined) ?? [], ...q };
}

export function useMarket(poolId?: `0x${string}`) {
  const q = useReadContract({
    address: lens,
    abi: KaratLensAbi,
    functionName: "market",
    args: poolId ? [poolId] : undefined,
    query: { enabled: !UNCONFIGURED && !!poolId, refetchInterval: 8_000 },
  });
  return { market: q.data as Market | undefined, ...q };
}

/* -------------------------------- dérivés --------------------------------- */

/** La valeur en dollars des fees déjà versés aux holders d'un marché. */
export function rewardsUsd(m: Market): number {
  const a = pairAsset(m.pairAsset);
  if (!a) return 0;
  return toNumber(m.totalRewardsReceived, a.decimals) * a.priceUsd;
}

/** Le volume échangé, en dollars, sur la vie du marché. */
export function volumeUsd(m: Market): number {
  const a = pairAsset(m.pairAsset);
  if (!a) return 0;
  return toNumber(m.quoteVolume, a.decimals) * a.priceUsd;
}

/**
 * La capitalisation, dérivée du tick courant.
 *
 * price(tick) = 1.0001^tick, exprimé en currency1 par currency0. On la ramène
 * en actif de paire par token, puis en dollars, puis on multiplie par la supply.
 */
export function marketCapUsd(m: Market): number {
  const a = pairAsset(m.pairAsset);
  if (!a) return 0;
  const raw = Math.pow(1.0001, m.tick);
  // Décalage de décimales entre les deux côtés du pool, puis inversion quand le
  // token n'est pas currency0.
  const dec = m.tokenIs0 ? 18 - a.decimals : a.decimals - 18;
  const pairPerToken = (m.tokenIs0 ? raw : 1 / raw) * Math.pow(10, dec);
  return pairPerToken * 1e9 * a.priceUsd;
}

/** Trié comme les onglets de la page markets. */
export type Tab = "trending" | "new" | "graduating" | "graduated";

export function sortFor(tab: Tab, markets: Market[]): Market[] {
  const live = markets.filter((m) => m.graduatedAt === 0n);
  switch (tab) {
    case "new":
      return [...markets].sort((a, b) => Number(b.launchedAt - a.launchedAt));
    case "graduating":
      // Les plus proches du cap d'abord, en ne gardant que ceux qui ont démarré.
      return live
        .filter((m) => m.curveProgressBps > 0)
        .sort((a, b) => b.curveProgressBps - a.curveProgressBps);
    case "graduated":
      return markets.filter((m) => m.graduatedAt !== 0n);
    case "trending":
    default:
      return [...markets].sort((a, b) => volumeUsd(b) - volumeUsd(a));
  }
}
