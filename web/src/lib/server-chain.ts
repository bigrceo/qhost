import { createPublicClient, http } from "viem";
import { CHAIN, KARAT, UNCONFIGURED } from "./chain";
import { KaratLaunchpadAbi, KaratLensAbi } from "./abi";

/**
 * Lecture on-chain côté serveur, pour les cartes de partage.
 *
 * Séparé de wagmi : une image OpenGraph est rendue sans navigateur, sans
 * wallet et sans React. Un seul client viem, sur le même endpoint que le front.
 */
export const serverClient = createPublicClient({
  transport: http(process.env.NEXT_PUBLIC_RPC_URL || CHAIN.rpcUrl, {
    timeout: 8_000,
    retryCount: 1,
  }),
});

export type ShareData = {
  name: string;
  symbol: string;
  logoURI: string;
  pairAsset: `0x${string}`;
  totalRewardsReceived: bigint;
  quoteVolume: bigint;
  tick: number;
  tokenIs0: boolean;
  curveProgressBps: number;
  graduated: boolean;
  swaps: number;
};

/** Ce qu'il faut pour dessiner la carte d'un token. `null` si on ne sait pas. */
export async function readShareData(token: string): Promise<ShareData | null> {
  if (UNCONFIGURED) return null;
  try {
    const poolId = await serverClient.readContract({
      address: KARAT.launchpad as `0x${string}`,
      abi: KaratLaunchpadAbi,
      functionName: "poolIdOf",
      args: [token as `0x${string}`],
    });
    if (!poolId || poolId === `0x${"0".repeat(64)}`) return null;

    const m = (await serverClient.readContract({
      address: KARAT.lens as `0x${string}`,
      abi: KaratLensAbi,
      functionName: "market",
      args: [poolId],
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    })) as any;

    return {
      name: m.name,
      symbol: m.symbol,
      logoURI: m.logoURI,
      pairAsset: m.pairAsset,
      totalRewardsReceived: m.totalRewardsReceived,
      quoteVolume: m.quoteVolume,
      tick: m.tick,
      tokenIs0: m.tokenIs0,
      curveProgressBps: m.curveProgressBps,
      graduated: m.graduatedAt !== 0n,
      swaps: m.swaps,
    };
  } catch {
    // Une carte de partage ne doit jamais faire échouer une page.
    return null;
  }
}

/**
 * Une image de token est-elle utilisable dans une carte de partage ?
 *
 * Le moteur de rendu des cartes ne sait pas rasteriser un SVG, et une image
 * cassée n'échoue pas : elle laisse un trou. On vérifie donc le type réel
 * avant de l'inclure, et on retombe sinon sur la pastille d'initiales, pour
 * qu'une carte ne parte jamais mutilée sur X.
 */
const RASTER = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);

export async function usableImage(uri?: string): Promise<string | null> {
  if (!uri || !/^https?:\/\//i.test(uri)) return null;
  try {
    const r = await fetch(uri, { method: "HEAD", signal: AbortSignal.timeout(2500) });
    if (!r.ok) return null;
    const type = (r.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    return RASTER.has(type) ? uri : null;
  } catch {
    return null;
  }
}
