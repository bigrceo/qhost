"use client";

import { Reveal } from "@/components/motion/Reveal";
import { useTokenIndex } from "@/lib/useTokenIndex";
import { pairAsset } from "@/lib/pairAssets";
import { formatAssetAmount } from "@/lib/reward";
import { explorerTx } from "@/lib/chain";
import type { Market } from "@/lib/useMarkets";

/**
 * Les trades, depuis le premier.
 *
 * L'index serveur scanne les logs du pool depuis le bloc de déploiement, donc
 * c'est l'historique entier et non un échantillon.
 *
 * L'adresse émettrice d'un swap v4 est celle du contrat qui a appelé le
 * PoolManager, le routeur le plus souvent, pas celle de l'acheteur. On ne
 * l'affiche donc pas comme si c'était lui : on renvoie à la transaction, où la
 * vérité complète se lit.
 */
export function TradesFeed({ market }: { market: Market }) {
  const { index, isLoading } = useTokenIndex(market.token);
  const asset = pairAsset(market.pairAsset);
  const trades = index.trades.map((t) => ({
    hash: t.hash as `0x${string}`,
    block: BigInt(t.block),
    amount0: BigInt(t.amount0),
    amount1: BigInt(t.amount1),
  }));
  const empty = index.ok && trades.length === 0;

  return (
    <div className="rounded-[24px] bg-panel p-7 sm:p-8">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[14px] font-medium text-muted">Trades</p>
        <p className="text-[12px] text-muted-2">{market.swaps} in total</p>
      </div>

      {isLoading ? (
        <p className="mt-5 text-[14px] text-muted">Reading the chain…</p>
      ) : empty ? (
        <p className="mt-5 text-[14px] text-muted">Nobody has traded this yet.</p>
      ) : (
        <ul className="mt-5 space-y-2">
          {trades.slice(0, 12).map((t) => {
            const tokenDelta = market.tokenIs0 ? t.amount0 : t.amount1;
            const quoteDelta = market.tokenIs0 ? t.amount1 : t.amount0;
            // Positif du côté du swappeur : il a reçu des tokens, donc il achète.
            const buy = tokenDelta > 0n;
            const abs = (v: bigint) => (v < 0n ? -v : v);

            return (
              <li key={`${t.hash}-${t.block}`}>
                <a
                  href={explorerTx(t.hash)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-3 rounded-[12px] bg-black/30 px-4 py-3 transition-transform duration-200 hover:scale-[1.01]"
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide ${
                        buy ? "bg-green-soft text-green" : "bg-red-soft text-red"
                      }`}
                    >
                      {buy ? "buy" : "sell"}
                    </span>
                    <span className="font-sans text-[14px] text-ink">
                      {formatAssetAmount(abs(tokenDelta), 18)} {market.symbol}
                    </span>
                  </span>
                  <span className="text-[13px] text-muted">
                    {formatAssetAmount(abs(quoteDelta), asset?.decimals ?? 18)} {asset?.symbol}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * La répartition de la supply.
 *
 * Une liste de holders classée serait fausse sans indexer : elle raterait
 * quiconque a acheté hors de la fenêtre de logs. Ces trois chiffres-là, eux,
 * sont exacts — ils viennent du ledger et du solde du pool. Le premier est
 * celui qui compte pour un acheteur : la part de la supply déjà sortie du pool.
 */
export function SupplySplit({
  market,
  totalSupply,
  inPool,
}: {
  market: Market;
  totalSupply?: bigint;
  inPool?: bigint;
}) {
  if (totalSupply === undefined || inPool === undefined) return null;

  const START = 1_000_000_000n * 10n ** 18n;
  const burned = START > totalSupply ? START - totalSupply : 0n;
  const held = market.eligibleSupply;
  const pct = (v: bigint) => Number((v * 10_000n) / START) / 100;

  const rows = [
    { label: "Held by holders", value: held, tone: "text-gold-gradient" },
    { label: "Still in the pool", value: inPool, tone: "text-ink" },
    { label: "Burned by sells", value: burned, tone: "text-ink" },
  ];

  return (
    <div className="rounded-[24px] bg-panel p-7 sm:p-8">
      <p className="text-[14px] font-medium text-muted">Supply</p>
      <div className="mt-5 space-y-4">
        {rows.map((r) => (
          <Reveal key={r.label} delay={0.05}>
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[14px] text-muted">{r.label}</span>
                <span className={`font-sans text-[16px] font-medium ${r.tone}`}>
                  {pct(r.value).toFixed(2)}%
                </span>
              </div>
              <div className="mt-2 h-[5px] w-full overflow-hidden rounded-full bg-white/[.08]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(pct(r.value), 100)}%`,
                    backgroundImage:
                      "linear-gradient(110deg, #ffd34d 0%, #f5be09 55%, #ecb500 100%)",
                    opacity: r.tone === "text-ink" ? 0.35 : 1,
                  }}
                />
              </div>
            </div>
          </Reveal>
        ))}
      </div>
      <p className="mt-5 text-[12px] leading-relaxed text-muted-2">
        Read straight from the token and the pool, so these are exact.
      </p>
    </div>
  );
}
