"use client";

import { useState } from "react";
import { parseEther, formatEther } from "viem";
import { useAccount, useSimulateContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { KaratRouterAbi, KaratTokenAbi } from "@/lib/abi";
import { KARAT } from "@/lib/chain";
import { buyPath, sellPath } from "@/lib/route";
import { pairAsset } from "@/lib/pairAssets";
import { formatAssetAmount } from "@/lib/reward";
import { ConnectButton } from "./ConnectButton";
import type { Market } from "@/lib/useMarkets";

/**
 * Acheter et vendre un token Karat, en une transaction.
 *
 * Le devis n'est pas une formule : c'est une simulation du vrai appel au
 * routeur, sur le vrai chemin, donc il inclut le frais dynamique que le hook
 * renverra — y compris la taxe de launch tant qu'elle court.
 */
export function KaratSwap({ market }: { market: Market }) {
  const { address, isConnected } = useAccount();
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("0.01");

  const asset = pairAsset(market.pairAsset);
  const router = KARAT.router as `0x${string}`;

  let parsed = 0n;
  try {
    parsed = parseEther(amount || "0");
  } catch {
    parsed = 0n;
  }

  const path =
    side === "buy"
      ? buyPath(market.token, market.pairAsset, market.tokenIs0, KARAT.hook)
      : sellPath(market.token, market.pairAsset, market.tokenIs0, KARAT.hook);

  const sim = useSimulateContract({
    address: router,
    abi: KaratRouterAbi,
    functionName: "swapExactInput",
    args: address && parsed > 0n ? [path, parsed, 0n, address] : undefined,
    value: side === "buy" ? parsed : 0n,
    query: { enabled: !!address && parsed > 0n && path.length > 0 },
  });

  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: mining, isSuccess } = useWaitForTransactionReceipt({ hash });

  const out = sim.data?.result as bigint | undefined;
  const outLabel =
    out === undefined
      ? null
      : side === "buy"
        ? `${formatAssetAmount(out, 18)} ${market.symbol}`
        : `${formatAssetAmount(out, asset?.decimals ?? 18)} ${asset?.symbol ?? ""}`;

  const needsApproval = side === "sell";

  return (
    <div className="rounded-[24px] bg-panel p-7 sm:p-8">
      <div className="flex gap-2">
        {(["buy", "sell"] as const).map((s) => (
          <button
            key={s}
            onClick={() => {
              setSide(s);
              setAmount(s === "buy" ? "0.01" : "1000");
            }}
            className={`rounded-full px-5 py-2 text-[14px] font-medium capitalize transition-transform duration-200 hover:scale-[1.02] ${
              side === s ? "bg-accent text-black" : "bg-white/[.06] text-muted"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <label className="mt-6 block text-[13px] text-muted">
        {side === "buy" ? "You pay (ETH)" : `You sell (${market.symbol})`}
      </label>
      <input
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        inputMode="decimal"
        className="mt-2 w-full rounded-[12px] bg-black/40 px-4 py-3 font-sans text-[22px] text-ink ring-1 ring-inset ring-white/10 outline-none focus:ring-accent/40"
      />

      <div className="mt-4 flex items-baseline justify-between gap-3">
        <span className="text-[13px] text-muted">You receive</span>
        <span className="font-sans text-[18px] font-medium text-ink">
          {sim.isLoading ? "…" : (outLabel ?? "—")}
        </span>
      </div>

      <p className="mt-2 text-[13px] text-muted-2">
        Fee right now: {(market.currentFeePips / 10_000).toFixed(2)}%
        {market.currentFeePips > market.feePips
          ? ". The launch tax is still decaying towards " +
            (market.feePips / 10_000).toFixed(2) + "%"
          : ""}
      </p>

      {!isConnected ? (
        <div className="mt-6">
          <ConnectButton full />
        </div>
      ) : (
        <div className="mt-6 space-y-2">
          {needsApproval && (
            <button
              onClick={() =>
                writeContract({
                  address: market.token,
                  abi: KaratTokenAbi,
                  functionName: "approve",
                  args: [router, parsed],
                })
              }
              className="w-full rounded-full bg-white/[.06] px-6 py-3 text-[15px] font-medium text-ink ring-1 ring-inset ring-white/10 transition-transform duration-200 hover:scale-[1.01]"
            >
              1. Approve {market.symbol}
            </button>
          )}
          <button
            disabled={!sim.data || isPending || mining}
            onClick={() => sim.data && writeContract(sim.data.request)}
            className="w-full rounded-full px-6 py-3 text-[15px] font-medium text-black transition-transform duration-200 hover:scale-[1.01] disabled:opacity-40"
            style={{
              backgroundImage:
                "linear-gradient(110deg, #dbe3ff 0%, #b9c8ff 55%, #a9baf5 100%)",
            }}
          >
            {isPending || mining
              ? "Confirming…"
              : needsApproval
                ? `2. Sell ${market.symbol}`
                : `Buy ${market.symbol}`}
          </button>
        </div>
      )}

      {sim.error && (
        <p className="mt-3 text-[13px] leading-relaxed text-red">
          {refusalText(sim.error.message, market)}
        </p>
      )}
      {isSuccess && <p className="mt-3 text-[13px] text-green">Done.</p>}
    </div>
  );
}

/**
 * Traduire un refus du contrat en phrase lisible. Les deux qu'un acheteur
 * rencontre vraiment sont le plafond anti-whale et le slippage.
 */
function refusalText(message: string, market: Market): string {
  if (message.includes("MaxBuyExceeded")) {
    const ends = new Date(Number(market.guardEndsAt) * 1000);
    return `That buy is over 1% of the supply, which is the cap for the first five minutes after a launch. It lifts at ${ends.toLocaleTimeString()}. Buy less, or wait.`;
  }
  if (message.includes("TooLittleReceived")) {
    return "The route cannot fill that size at this price. Try a smaller amount.";
  }
  if (message.includes("insufficient funds")) {
    return "Not enough balance for that, plus gas.";
  }
  return "The chain refused this trade. Check the amount and your balance.";
}
