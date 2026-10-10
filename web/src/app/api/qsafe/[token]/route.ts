import { NextResponse } from "next/server";
import { createPublicClient, http, isAddress, formatEther } from "viem";
import { CHAIN } from "@/lib/chain";
import { Q } from "@/lib/qchain";
import { QIdentityAbi, QVaultAbi } from "@/lib/qabi";
import { kvJson } from "@/lib/kv";
import { qsafe } from "@/lib/qsafe";
import { ETH_USD, pairAsset } from "@/lib/pairAssets";

export const revalidate = 0;
export type CoinMeta = { vaultId: `0x${string}`; root: `0x${string}`; pairAsset?: `0x${string}`; creator?: string; at: number };

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isAddress(token)) return NextResponse.json({ error: "bad token" }, { status: 400 });
  const meta = await kvJson<CoinMeta | null>(`coin:${token.toLowerCase()}`, null);
  if (!Q.identity || !Q.vault) return NextResponse.json({ ...qsafe({ vaultOpen: false, feesVaultedEth: 0, feesClaimedEth: 0, holdersVaultedShare: 0 }), identity: false, vaultId: null });
  const client = createPublicClient({ transport: http(CHAIN.rpcUrl) });
  const root = await client.readContract({ address: Q.identity, abi: QIdentityAbi, functionName: "rootOf", args: [token] }).catch(() => "0x" + "0".repeat(64));
  const identity = root !== "0x" + "0".repeat(64);
  let vaultedUsd = 0;
  if (meta?.vaultId) {
    const [ethBal, tokBal] = await Promise.all([
      client.readContract({ address: Q.vault, abi: QVaultAbi, functionName: "balance", args: [meta.vaultId, "0x0000000000000000000000000000000000000000"] }).catch(() => 0n),
      meta.pairAsset ? client.readContract({ address: Q.vault, abi: QVaultAbi, functionName: "balance", args: [meta.vaultId, meta.pairAsset] }).catch(() => 0n) : Promise.resolve(0n),
    ]);
    const pa = meta.pairAsset ? pairAsset(meta.pairAsset) : undefined;
    vaultedUsd = Number(formatEther(ethBal)) * ETH_USD + (pa ? (Number(tokBal) / 10 ** pa.decimals) * pa.priceUsd : 0);
  }
  // fees part: anything swept counts; scaled by log so $100 already shows progress
  const feesVaulted = vaultedUsd > 0 ? Math.min(1, Math.log10(1 + vaultedUsd) / 3) : 0;
  const s = qsafe({ vaultOpen: !!meta?.vaultId || identity, feesVaultedEth: feesVaulted, feesClaimedEth: 1 - feesVaulted, holdersVaultedShare: 0 });
  return NextResponse.json({ ...s, identity, vaultId: meta?.vaultId ?? null, vaultedUsd }, { headers: { "cache-control": "public, max-age=30" } });
}
