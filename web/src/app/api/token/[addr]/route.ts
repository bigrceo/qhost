import { NextResponse } from "next/server";
import { parseAbiItem, type Log } from "viem";
import { serverClient } from "@/lib/server-chain";
import { V4, KARAT, UNCONFIGURED } from "@/lib/chain";

/**
 * L'indexer, tel qu'on peut le faire sans base de données.
 *
 * Il lit les logs depuis le bloc de déploiement du launchpad — pas depuis la
 * genèse, ce serait 73 millions de blocs — par tranches, et met le résultat en
 * cache côté serveur. Les soldes sont reconstruits à partir des Transfer, donc
 * la liste des holders est COMPLÈTE, contrairement à ce qu'on peut faire en
 * lisant une fenêtre glissante depuis le navigateur.
 *
 * Ce que ça ne fait pas : tenir à l'échelle. Chaque relecture après expiration
 * du cache rescanne l'intervalle, qui grandit avec la chaîne. C'est tenable
 * pour un lancement, pas pour un an. La vraie réponse est un indexer qui
 * persiste ; celui-ci est honnête sur ce qu'il est.
 *
 * Le bloc de départ vient du reçu de broadcast, jamais de `block.number` :
 * sur cette chaîne l'EVM compte à ~26 M pendant qu'eth_getLogs compte à ~73 M.
 */
const TRANSFER = parseAbiItem(
  "event Transfer(address indexed from, address indexed to, uint256 value)",
);
const SWAP = parseAbiItem(
  "event Swap(bytes32 indexed id, address indexed sender, int128 amount0, int128 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick, uint24 fee)",
);

// the chain's RPC accepts up to 10,000,000 blocks per eth_getLogs: two requests cover the whole history, not sixty
const CHUNK = 9_500_000n;
const ZERO = "0x0000000000000000000000000000000000000000";

export const revalidate = 45;

type Chunked = { fromBlock: bigint; toBlock: bigint };

function* ranges(from: bigint, to: bigint): Generator<Chunked> {
  let cursor = from;
  while (cursor <= to) {
    const end = cursor + CHUNK - 1n > to ? to : cursor + CHUNK - 1n;
    yield { fromBlock: cursor, toBlock: end };
    cursor = end + 1n;
  }
}

export async function GET(_req: Request, ctx: { params: Promise<{ addr: string }> }) {
  const { addr } = await ctx.params;
  const token = addr as `0x${string}`;
  const deployBlock = BigInt(process.env.NEXT_PUBLIC_DEPLOY_BLOCK ?? "0");

  if (UNCONFIGURED || deployBlock === 0n) {
    return NextResponse.json({ ok: false, reason: "not configured" }, { status: 200 });
  }

  try {
    const head = await serverClient.getBlockNumber();
    const poolId = (await serverClient.readContract({
      address: KARAT.launchpad as `0x${string}`,
      abi: [parseAbiItem("function poolIdOf(address) view returns (bytes32)")],
      functionName: "poolIdOf",
      args: [token],
    })) as `0x${string}`;

    // Un compte par adresse, reconstruit transfert par transfert.
    const balances = new Map<string, bigint>();
    const bump = (who: string, delta: bigint) => {
      if (who === ZERO) return;
      balances.set(who, (balances.get(who) ?? 0n) + delta);
    };

    const trades: {
      block: string;
      hash: string;
      amount0: string;
      amount1: string;
    }[] = [];

    for (const r of ranges(deployBlock, head)) {
      const [transfers, swaps] = await Promise.all([
        serverClient.getLogs({ address: token, event: TRANSFER, ...r }),
        poolId && poolId !== `0x${"0".repeat(64)}`
          ? serverClient.getLogs({
              address: V4.poolManager as `0x${string}`,
              event: SWAP,
              args: { id: poolId },
              ...r,
            })
          : Promise.resolve([]),
      ]);

      for (const l of transfers as (Log & {
        args: { from: `0x${string}`; to: `0x${string}`; value: bigint };
      })[]) {
        bump(l.args.from.toLowerCase(), -l.args.value);
        bump(l.args.to.toLowerCase(), l.args.value);
      }

      for (const l of swaps as (Log & {
        args: { amount0: bigint; amount1: bigint };
      })[]) {
        trades.push({
          block: String(l.blockNumber),
          hash: l.transactionHash!,
          amount0: String(l.args.amount0),
          amount1: String(l.args.amount1),
        });
      }
    }

    const holders = [...balances.entries()]
      .filter(([, v]) => v > 0n)
      .sort((a, b) => (b[1] > a[1] ? 1 : b[1] < a[1] ? -1 : 0))
      .slice(0, 100)
      .map(([address, balance]) => ({ address, balance: String(balance) }));

    return NextResponse.json({
      ok: true,
      scannedFrom: String(deployBlock),
      scannedTo: String(head),
      holders,
      holderCount: [...balances.values()].filter((v) => v > 0n).length,
      trades: trades.reverse().slice(0, 50),
      tradeCount: trades.length,
    });
  } catch (e) {
    // Une page de token ne doit jamais tomber parce que l'indexation a échoué.
    return NextResponse.json(
      { ok: false, reason: e instanceof Error ? e.message : "unavailable" },
      { status: 200 },
    );
  }
}
