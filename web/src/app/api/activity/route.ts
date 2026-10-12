import { NextResponse } from "next/server";
import { parseAbiItem, type Log } from "viem";
import { serverClient } from "@/lib/server-chain";
import { V4, KARAT, UNCONFIGURED } from "@/lib/chain";

/**
 * Tout ce qui se passe sur le pad, dans l'ordre.
 *
 * Trois sources fusionnées : les launches, les swaps sur les pools Karat, et
 * les claims sur les tokens. Un launchpad où rien ne bouge se lit comme un
 * launchpad mort, même quand tout fonctionne — c'est ce flux qui donne le
 * pouls.
 *
 * Pas d'appel `getBlock` par événement : la chaîne produit un bloc toutes les
 * 0,102 seconde, donc l'écart avec la tête donne l'âge à la seconde près, pour
 * un seul appel au lieu de cinquante.
 */
const LAUNCHED = parseAbiItem(
  "event Launched(address indexed token, address indexed pairAsset, address indexed creator, bytes32 poolId, uint256 firstBuy)",
);
const SWAP = parseAbiItem(
  "event Swap(bytes32 indexed id, address indexed sender, int128 amount0, int128 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick, uint24 fee)",
);
const CLAIMED = parseAbiItem(
  "event RewardClaimed(address indexed account, uint256 amount, address indexed caller)",
);

/** Mesuré sur la chaîne : 0,102 s par bloc. */
export const BLOCK_SECONDS = 0.102;
const CHUNK = 9_500_000n; // the RPC allows 10M blocks per eth_getLogs

export const revalidate = 10;

export type Event =
  | { kind: "launch"; block: string; hash: string; token: string; creator: string }
  | { kind: "trade"; block: string; hash: string; poolId: string; token0: string; token1: string }
  | { kind: "claim"; block: string; hash: string; token: string; account: string; amount: string };

export async function GET() {
  if (UNCONFIGURED) return NextResponse.json({ ok: false, events: [], blockSeconds: BLOCK_SECONDS });

  const deployBlock = BigInt(process.env.NEXT_PUBLIC_DEPLOY_BLOCK ?? "0");
  if (deployBlock === 0n) {
    return NextResponse.json({ ok: false, events: [], blockSeconds: BLOCK_SECONDS });
  }

  try {
    const head = await serverClient.getBlockNumber();
    const events: Event[] = [];
    const tokens: `0x${string}`[] = [];
    const poolIds: `0x${string}`[] = [];
    const symbolOf: Record<string, string> = {};

    for (let from = deployBlock; from <= head; from += CHUNK) {
      const to = from + CHUNK - 1n > head ? head : from + CHUNK - 1n;
      const logs = (await serverClient.getLogs({
        address: KARAT.launchpad as `0x${string}`,
        event: LAUNCHED,
        fromBlock: from,
        toBlock: to,
      })) as (Log & {
        args: { token: `0x${string}`; creator: `0x${string}`; poolId: `0x${string}` };
      })[];
      for (const l of logs) {
        tokens.push(l.args.token);
        poolIds.push(l.args.poolId);
        events.push({
          kind: "launch",
          block: String(l.blockNumber),
          hash: l.transactionHash!,
          token: l.args.token,
          creator: l.args.creator,
        });
      }
    }

    if (tokens.length) {
      // Les symboles, une fois, pour rendre le flux lisible.
      const syms = await Promise.all(
        tokens.map((t) =>
          serverClient
            .readContract({
              address: t,
              abi: [parseAbiItem("function symbol() view returns (string)")],
              functionName: "symbol",
            })
            .catch(() => ""),
        ),
      );
      tokens.forEach((t, i) => (symbolOf[t.toLowerCase()] = syms[i] as string));

      for (let from = deployBlock; from <= head; from += CHUNK) {
        const to = from + CHUNK - 1n > head ? head : from + CHUNK - 1n;
        const [swaps, claims] = await Promise.all([
          serverClient.getLogs({
            address: V4.poolManager as `0x${string}`,
            event: SWAP,
            args: { id: poolIds },
            fromBlock: from,
            toBlock: to,
          }),
          serverClient.getLogs({ address: tokens, event: CLAIMED, fromBlock: from, toBlock: to }),
        ]);

        for (const l of swaps as (Log & { args: { id: `0x${string}` } })[]) {
          events.push({
            kind: "trade",
            block: String(l.blockNumber),
            hash: l.transactionHash!,
            poolId: l.args.id,
            token0: "",
            token1: "",
          });
        }
        for (const l of claims as (Log & {
          args: { account: `0x${string}`; amount: bigint };
        })[]) {
          events.push({
            kind: "claim",
            block: String(l.blockNumber),
            hash: l.transactionHash!,
            token: l.address,
            account: l.args.account,
            amount: String(l.args.amount),
          });
        }
      }
    }

    events.sort((a, b) => (BigInt(b.block) > BigInt(a.block) ? 1 : -1));

    return NextResponse.json({
      ok: true,
      head: String(head),
      blockSeconds: BLOCK_SECONDS,
      symbolOf,
      poolToken: Object.fromEntries(poolIds.map((p, i) => [p.toLowerCase(), tokens[i]])),
      events: events.slice(0, 40),
    });
  } catch (e) {
    return NextResponse.json({
      ok: false,
      events: [],
      blockSeconds: BLOCK_SECONDS,
      reason: e instanceof Error ? e.message : "unavailable",
    });
  }
}
