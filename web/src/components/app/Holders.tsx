"use client";

import { explorerAddress } from "@/lib/chain";
import { formatAssetAmount } from "@/lib/reward";
import { useTokenIndex } from "@/lib/useTokenIndex";
import type { Market } from "@/lib/useMarkets";

/**
 * Les holders, classés.
 *
 * Reconstruits à partir de tous les Transfer depuis le déploiement, donc la
 * liste est complète — pas un échantillon. Le pool, le launchpad et le trésor
 * y apparaissent pour ce qu'ils sont, parce qu'un lecteur qui voit « 90 % » sur
 * une ligne doit pouvoir constater que c'est la liquidité verrouillée et non
 * une baleine.
 */
const KNOWN: Record<string, string> = {};

export function Holders({ market, poolManager }: { market: Market; poolManager: string }) {
  const { index, isLoading } = useTokenIndex(market.token);

  KNOWN[poolManager.toLowerCase()] = "the pool";
  KNOWN[market.creator.toLowerCase()] = "creator";

  const supply = 1_000_000_000n * 10n ** 18n;
  const pct = (v: bigint) => Number((v * 10_000n) / supply) / 100;

  return (
    <div className="rounded-[24px] bg-panel p-7 sm:p-8">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[14px] font-medium text-muted">Holders</p>
        {index.ok && <p className="text-[12px] text-muted-2">{index.holderCount} in total</p>}
      </div>

      {isLoading ? (
        <p className="mt-5 text-[14px] text-muted">Indexing…</p>
      ) : !index.ok ? (
        <p className="mt-5 text-[14px] leading-relaxed text-muted">
          The index is unavailable right now. The figures above come straight from the
          contracts and are unaffected.
        </p>
      ) : index.holders.length === 0 ? (
        <p className="mt-5 text-[14px] text-muted">Nobody holds this yet.</p>
      ) : (
        <ul className="mt-5 space-y-1">
          {index.holders.slice(0, 15).map((h, i) => {
            const bal = BigInt(h.balance);
            const tag = KNOWN[h.address];
            return (
              <li
                key={h.address}
                className="flex items-center justify-between gap-3 rounded-[10px] px-3 py-2 odd:bg-black/20"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="w-5 shrink-0 text-[12px] text-muted-2">{i + 1}</span>
                  <a
                    href={explorerAddress(h.address)}
                    target="_blank"
                    rel="noreferrer"
                    className="truncate font-mono text-[13px] text-accent"
                  >
                    {h.address.slice(0, 6)}…{h.address.slice(-4)}
                  </a>
                  {tag && (
                    <span className="shrink-0 rounded-full bg-white/[.06] px-2 py-0.5 text-[11px] text-muted">
                      {tag}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-[13px] text-ink">{pct(bal).toFixed(2)}%</span>
                  <span className="block text-[11px] text-muted-2">
                    {formatAssetAmount(bal, 18)}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
