"use client";

import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { useState } from "react";
import { KaratTokenAbi, KaratCompounderAbi } from "@/lib/abi";
import { KARAT } from "@/lib/chain";
import { karatHop } from "@/lib/route";
import { pairAsset } from "@/lib/pairAssets";
import { rewardLine, assetDisclaimer, assetUsd, usd } from "@/lib/reward";
import { ConnectButton } from "./ConnectButton";
import type { Market } from "@/lib/useMarkets";

/**
 * Le reçu : ce que vous avez déjà gagné, et le bouton qui vous le verse.
 *
 * Trois règles tenues ici, et nulle part ailleurs sur le site :
 *  - jamais de projection, de rendement ni d'« estimation » : uniquement ce que
 *    la chaîne a déjà crédité ;
 *  - jamais d'once ni de gramme : GLD suit le cours d'un ETF sur l'or, ce n'est
 *    pas une créance sur du métal, et le dire autrement serait faux ;
 *  - au démarrage les montants sont des centimes. On les affiche tels quels,
 *    avec assez de décimales pour qu'ils ne s'arrondissent pas à zéro.
 */
export function RewardReceipt({ market }: { market: Market }) {
  const { address, isConnected } = useAccount();
  const asset = pairAsset(market.pairAsset);

  const owed = useReadContract({
    address: market.token,
    abi: KaratTokenAbi,
    functionName: "withdrawableRewardOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address, refetchInterval: 10_000 },
  });

  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: mining, isSuccess } = useWaitForTransactionReceipt({ hash });
  const [mode, setMode] = useState<"claim" | "compound">("claim");

  const raw = (owed.data as bigint | undefined) ?? 0n;
  const compounder = KARAT.compounder as `0x${string}`;

  // L'allocation accordée au compounder est exactement la récompense en attente :
  // il ne peut rien déplacer d'autre, et rien ne reste ouvert après coup.
  const allowance = useReadContract({
    address: market.pairAsset,
    abi: KaratTokenAbi,
    functionName: "allowance",
    args: address && compounder ? [address, compounder] : undefined,
    query: { enabled: !!address && !!compounder },
  });
  const approvedEnough = ((allowance.data as bigint | undefined) ?? 0n) >= raw && raw > 0n;
  const line = rewardLine(raw, market.pairAsset);
  const paidOut = market.totalRewardsReceived;
  const paidUsd = assetUsd(paidOut, market.pairAsset);

  return (
    <div className="relative overflow-hidden rounded-[24px] bg-panel-gold p-7 sm:p-8">
      <div
        aria-hidden
        className="gold-glow pointer-events-none absolute inset-x-0 bottom-0 h-[160px] opacity-40"
      />

      <p className="relative text-[14px] font-medium text-muted">You have earned</p>

      <div className="relative mt-4">
        <p className="font-sans text-[40px] font-medium leading-none tracking-[-0.02em] text-gold-gradient sm:text-[48px]">
          {line.amount} {line.symbol}
        </p>
        <p className="mt-2 text-[14px] text-muted">
          {line.value ? `${line.value} at the last measured price` : " "}
        </p>
      </div>

      <div className="relative mt-6">
        {!isConnected ? (
          <ConnectButton full />
        ) : (
          <>
            {/* Prendre l'or, ou le renvoyer acheter du token. Le second n'est
                jamais le défaut : c'est un choix, pas un réglage. */}
            <div className="mb-3 flex gap-2">
              {(["claim", "compound"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  disabled={m === "compound" && !compounder}
                  className={`rounded-full px-4 py-1.5 text-[13px] font-medium capitalize transition-transform duration-200 hover:scale-[1.02] disabled:opacity-30 ${
                    mode === m ? "bg-accent text-black" : "bg-white/[.06] text-muted"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {mode === "claim" ? (
              <button
                disabled={raw === 0n || isPending || mining}
                onClick={() =>
                  writeContract({
                    address: market.token,
                    abi: KaratTokenAbi,
                    functionName: "claimRewards",
                  })
                }
                className="w-full rounded-full px-6 py-3 text-[15px] font-medium text-black transition-transform duration-200 hover:scale-[1.01] disabled:opacity-40"
                style={{
                  backgroundImage:
                    "linear-gradient(110deg, #ffd34d 0%, #f5be09 55%, #ecb500 100%)",
                }}
              >
                {isPending || mining
                  ? "Claiming…"
                  : raw === 0n
                    ? "Nothing to claim yet"
                    : `Claim ${line.amount} ${line.symbol}`}
              </button>
            ) : !approvedEnough ? (
              <button
                disabled={raw === 0n}
                onClick={() =>
                  writeContract({
                    address: market.pairAsset,
                    abi: KaratTokenAbi,
                    functionName: "approve",
                    args: [compounder, raw],
                  })
                }
                className="w-full rounded-full bg-white/[.06] px-6 py-3 text-[15px] font-medium text-ink ring-1 ring-inset ring-white/10 transition-transform duration-200 hover:scale-[1.01] disabled:opacity-40"
              >
                {raw === 0n ? "Nothing to compound yet" : `1. Allow ${line.amount} ${line.symbol}`}
              </button>
            ) : (
              <button
                disabled={isPending || mining}
                onClick={() =>
                  writeContract({
                    address: compounder,
                    abi: KaratCompounderAbi,
                    functionName: "compound",
                    args: [
                      market.token,
                      [karatHop(market.token, market.pairAsset, market.tokenIs0, KARAT.hook, true)],
                      1n,
                    ],
                  })
                }
                className="w-full rounded-full px-6 py-3 text-[15px] font-medium text-black transition-transform duration-200 hover:scale-[1.01] disabled:opacity-40"
                style={{
                  backgroundImage:
                    "linear-gradient(110deg, #ffd34d 0%, #f5be09 55%, #ecb500 100%)",
                }}
              >
                {isPending || mining ? "Compounding…" : `2. Buy ${market.symbol} with it`}
              </button>
            )}

            {mode === "compound" && (
              <p className="mt-3 text-[12px] leading-relaxed text-muted-2">
                Your reward is claimed and spent on {market.symbol} in one transaction. The{" "}
                {line.symbol} is never held by us, and the allowance you grant is exactly
                what is owed to you.
              </p>
            )}
          </>
        )}
        {isSuccess && <p className="mt-3 text-[13px] text-green">Paid.</p>}
      </div>

      <div className="relative mt-6 border-t border-white/10 pt-5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[13px] text-muted">Paid to all holders so far</span>
          <span className="text-[14px] font-medium text-ink">
            {rewardLine(paidOut, market.pairAsset).amount} {line.symbol}
            {paidUsd !== null ? ` · ${usd(paidUsd)}` : ""}
          </span>
        </div>
        <p className="mt-4 text-[12px] leading-relaxed text-muted-2">
          {asset ? assetDisclaimer(asset.symbol) : ""} Rewards come from this pool&apos;s own
          trading fees and exist only if it trades. Nothing here is a forecast.
        </p>
      </div>
    </div>
  );
}
