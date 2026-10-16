import { isSolanaAddress, scanSolana, type SolScan } from "@/lib/solscan";
import { kvJson, kvSet } from "@/lib/kv";

/** A Solana scan for share links and their preview image. Cached ten minutes so X's crawler doesn't hammer the nodes. */
export async function shareScan(address: string): Promise<SolScan | null> {
  if (!isSolanaAddress(address)) return null;
  const key = `share:${address}`;
  const hit = await kvJson<{ t: number; s: SolScan } | null>(key, null);
  if (hit && Date.now() - hit.t < 600_000) return hit.s;
  try {
    const s = await scanSolana(address);
    await kvSet(key, { t: Date.now(), s }).catch(() => {});
    return s;
  } catch {
    return hit?.s ?? null;
  }
}

export const scoreColor = (n: number) => (n >= 70 ? "#ff5a5f" : n >= 35 ? "#ffcc66" : "#b9c8ff");
