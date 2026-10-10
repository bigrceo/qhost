"use client";

import { useEffect, useState } from "react";
import { ECONOMICS } from "@/lib/chain";

/**
 * La taxe de launch qui tombe, en direct.
 *
 * Pendant soixante secondes le fee passe de 50 % au fee du créateur, de façon
 * strictement linéaire. C'est la chose la plus regardable du produit et elle
 * était jusqu'ici invisible : le contrat la calcule à chaque swap, personne ne
 * la voyait descendre.
 *
 * Rien n'est simulé — la formule est exactement celle de `KaratHook.feeFor`,
 * et le chiffre affiché est celui que paierait un acheteur à cet instant.
 */
export function LaunchTax({
  launchedAt,
  feePips,
  compact = false,
}: {
  launchedAt: bigint;
  feePips: number;
  compact?: boolean;
}) {
  const [now, setNow] = useState(() => Date.now() / 1000);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now() / 1000), 100);
    return () => clearInterval(t);
  }, []);

  const started = Number(launchedAt);
  const elapsed = now - started;
  const window = ECONOMICS.launchTaxWindow;

  if (!started || elapsed < 0 || elapsed >= window) return null;

  const remaining = window - elapsed;
  const extra = ((ECONOMICS.launchTaxPips - feePips) * remaining) / window;
  const fee = (feePips + extra) / 10_000;
  const progress = (elapsed / window) * 100;

  if (compact) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-orange/15 px-2.5 py-1 text-[11px] font-medium text-orange-2">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange" />
        {fee.toFixed(1)}% · {remaining.toFixed(0)}s
      </span>
    );
  }

  return (
    <div className="rounded-[24px] bg-panel-gold p-7 sm:p-8">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[14px] font-medium text-muted">Launch tax, falling</p>
        <p className="text-[13px] text-muted">{remaining.toFixed(1)}s left</p>
      </div>

      <p className="mt-4 font-sans text-[52px] font-medium leading-none tracking-[-0.02em] text-gold-gradient tabular-nums">
        {fee.toFixed(2)}%
      </p>

      <div className="mt-5 h-[6px] w-full overflow-hidden rounded-full bg-black/40">
        <div
          className="h-full rounded-full transition-[width] duration-100 ease-linear"
          style={{
            width: `${progress}%`,
            backgroundImage: "linear-gradient(110deg, #ffd34d 0%, #f5be09 55%, #ecb500 100%)",
          }}
        />
      </div>

      <p className="mt-4 text-[12px] leading-relaxed text-muted-2">
        Every buy right now pays {fee.toFixed(2)}%. In {remaining.toFixed(0)} seconds it
        settles at {(feePips / 10_000).toFixed(2)}% and stays there. Sniping the first
        block mostly pays the market, which is the point.
      </p>
    </div>
  );
}
