"use client";
import { useReadContract } from "wagmi";
import { BRAND } from "./brand";
import { KaratTokenAbi } from "./abi";

const DEAD = "0x000000000000000000000000000000000000dEaD" as const;
/** $QHOST sitting at the dead address, read from the chain. */
export function useBurn() {
  const q = useReadContract({ address: BRAND.ca as `0x${string}`, abi: KaratTokenAbi, functionName: "balanceOf", args: [DEAD], query: { refetchInterval: 30_000 } });
  const burned = q.data ? Number(q.data as bigint) / 1e18 : 0;
  return { burned, pct: (burned / 1e9) * 100, loaded: q.data !== undefined, dead: DEAD };
}
