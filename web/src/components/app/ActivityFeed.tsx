"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { explorerTx, explorerAddress } from "@/lib/chain";
import { formatAssetAmount } from "@/lib/reward";

/**
 * Le pouls du pad.
 *
 * Un launchpad où rien ne bouge se lit comme un launchpad mort, même quand
 * tout fonctionne. Ce flux existe pour ça : chaque launch, chaque trade,
 * chaque claim, dans l'ordre, avec un âge qui se met à jour à la seconde.
 *
 * L'âge se calcule à partir de l'écart de blocs, pas d'un appel par
 * événement : la chaîne pose un bloc toutes les 0,102 seconde, ce qui donne
 * la seconde près pour rien.
 *
 * Rien n'est inventé ici. Un flux vide reste vide et le dit.
 */
type Ev = {
  kind: "launch" | "trade" | "claim";
  block: string;
  hash: string;
  token?: string;
  creator?: string;
  account?: string;
  amount?: string;
  poolId?: string;
};

type Feed = {
  ok: boolean;
  head?: string;
  blockSeconds: number;
  symbolOf?: Record<string, string>;
  poolToken?: Record<string, string>;
  events: Ev[];
};

const TONE = {
  launch: { dot: "bg-accent", label: "launched" },
  trade: { dot: "bg-green", label: "traded" },
  claim: { dot: "bg-accent-light", label: "claimed" },
} as const;

function ago(seconds: number) {
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${Math.floor(seconds)}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

const short = (a?: string) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");

export function ActivityFeed() {
  const { data } = useQuery<Feed>({
    queryKey: ["activity"],
    queryFn: async () => (await fetch("/api/activity")).json(),
    refetchInterval: 8_000,
    staleTime: 5_000,
  });

  // Les âges avancent entre deux requêtes : sans ce tick le flux se figerait
  // pendant huit secondes et perdrait exactement ce pour quoi il existe.
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const events = data?.events ?? [];
  if (!data?.ok || events.length === 0) return null;

  const head = Number(data.head ?? 0);
  const symbolOf = data.symbolOf ?? {};
  const poolToken = data.poolToken ?? {};

  return (
    <div className="rounded-[24px] bg-panel p-6 sm:p-7">
      <div className="flex items-center gap-2.5">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-green" />
        </span>
        <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-muted">Live</p>
      </div>

      <ul className="mt-5 space-y-1">
        <AnimatePresence initial={false}>
          {events.slice(0, 8).map((e) => {
            const token = e.kind === "trade" ? poolToken[(e.poolId ?? "").toLowerCase()] : e.token;
            const symbol = symbolOf[(token ?? "").toLowerCase()] ?? "";
            const seconds = Math.max(0, (head - Number(e.block)) * data.blockSeconds);
            const tone = TONE[e.kind];

            return (
              <motion.li
                key={`${e.hash}-${e.kind}-${e.block}`}
                initial={{ opacity: 0.001, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", bounce: 0, duration: 0.45 }}
              >
                <div className="flex items-center justify-between gap-3 rounded-[10px] px-3 py-2 text-[13px] odd:bg-black/20">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tone.dot}`} />
                    {e.kind === "claim" ? (
                      <span className="truncate text-muted">
                        <a
                          href={explorerAddress(e.account ?? "")}
                          target="_blank"
                          rel="noreferrer"
                          className="text-ink"
                        >
                          {short(e.account)}
                        </a>{" "}
                        claimed{" "}
                        <span className="text-accent">
                          {formatAssetAmount(BigInt(e.amount ?? "0"), 18)}
                        </span>{" "}
                        from
                      </span>
                    ) : (
                      <span className="truncate text-muted">
                        {e.kind === "launch" ? "new launch" : "trade on"}
                      </span>
                    )}
                    {token && (
                      <Link href={`/t/${token}`} className="shrink-0 font-medium text-ink">
                        ${symbol}
                      </Link>
                    )}
                  </span>
                  <a
                    href={explorerTx(e.hash)}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 text-[12px] text-muted-2 hover:text-accent"
                  >
                    {ago(seconds)}
                  </a>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}
