"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { TokenIcon } from "@/components/app/TokenIcon";
import { useMarkets, sortFor, volumeUsd, marketCapUsd, rewardsUsd, type Market, type Tab } from "@/lib/useMarkets";
import { pairAsset, ORDERED } from "@/lib/pairAssets";
import { Button } from "@/components/ui/Button";
import { compactUsd, rewardLine } from "@/lib/reward";
import { TokenImage } from "./TokenImage";
import { LaunchTax } from "./LaunchTax";
import { UNCONFIGURED } from "@/lib/chain";

const TABS: { key: Tab; label: string }[] = [
  { key: "trending", label: "Trending" },
  { key: "new", label: "New" },
  { key: "graduating", label: "Near the cap" },
  { key: "graduated", label: "Graduated" },
];

export function MarketGrid() {
  const { markets, isLoading } = useMarkets();
  const [tab, setTab] = useState<Tab>("trending");
  const [asset, setAsset] = useState<string>("");

  const rows = useMemo(() => {
    const filtered = asset
      ? markets.filter((m) => m.pairAsset.toLowerCase() === asset.toLowerCase())
      : markets;
    return sortFor(tab, filtered);
  }, [markets, tab, asset]);

  if (UNCONFIGURED) {
    return (
      <Empty
        title="Not connected to a deployment"
        body="NEXT_PUBLIC_LAUNCHPAD and NEXT_PUBLIC_LENS are unset, so there is nothing to read. Point them at a deployment, or at a local fork, and this fills in."
      />
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`shrink-0 rounded-full px-5 py-2.5 text-[14px] font-medium transition-transform duration-200 hover:scale-[1.02] ${
                tab === t.key
                  ? "bg-accent text-black"
                  : "bg-panel text-muted ring-1 ring-inset ring-white/10"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <select
          value={asset}
          onChange={(e) => setAsset(e.target.value)}
          className="appearance-none rounded-full bg-panel bg-no-repeat py-2.5 pl-5 pr-11 text-[14px] text-ink ring-1 ring-inset ring-white/10"
          style={{
            // La flèche native colle au bord et ignore le padding : on dessine la nôtre.
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none'%3E%3Cpath d='M3 4.5 6 7.5 9 4.5' stroke='%23a1a1a1' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
            backgroundPosition: "right 18px center",
          }}
        >
          <option value="">All pairs</option>
          {ORDERED.map((a) => (
            <option key={a.address} value={a.address}>
              {a.symbol}
            </option>
          ))}
        </select>
      </div>

      {isLoading && rows.length === 0 ? (
        <Empty title="Reading the chain…" body="" />
      ) : rows.length === 0 ? (
        <FirstLaunch filtered={!!asset} />
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((m, i) => (
            <Reveal key={m.token} delay={Math.min(i, 8) * 0.05}>
              <MarketCard m={m} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}

function MarketCard({ m }: { m: Market }) {
  const a = pairAsset(m.pairAsset);
  const progress = Math.min(m.curveProgressBps / 100, 100);
  const graduated = m.graduatedAt !== 0n;
  const paid = rewardsUsd(m);
  const line = rewardLine(m.totalRewardsReceived, m.pairAsset);

  return (
    <Link
      href={`/t/${m.token}`}
      className="group flex h-full flex-col justify-between rounded-[24px] bg-panel p-7 transition-transform duration-200 hover:scale-[1.01] sm:p-8"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <TokenImage uri={m.logoURI} symbol={m.symbol} size={44} />
          <div className="min-w-0">
            <p className="truncate text-[17px] font-medium text-ink">{m.name}</p>
            <p className="mt-0.5 text-[14px] text-muted">${m.symbol}</p>
          </div>
        </div>
        <span className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="flex items-center gap-2 rounded-full bg-panel-gold px-3 py-1.5">
            {a ? <TokenIcon symbol={a.symbol} size={18} /> : null}
            <span className="text-[13px] font-medium text-accent">{a?.symbol ?? "?"}</span>
          </span>
          <LaunchTax launchedAt={m.launchedAt} feePips={m.feePips} compact />
        </span>
      </div>

      <div className="mt-6">
        {/*
          Le chiffre de tête est ce que ce token a DÉJÀ versé à ses holders : la
          seule métrique qu'aucun autre pad ne peut afficher. Tant qu'un token
          n'a rien versé, afficher $0.00 en grand le ferait passer pour mort —
          on montre alors la capitalisation, et on dit franchement qu'il n'a pas
          encore tourné.
        */}
        {paid > 0 ? (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-sans text-[26px] font-medium leading-none tracking-[-0.02em] text-gold-gradient">
                {compactUsd(paid)}
              </span>
              <span className="text-[13px] text-muted">{compactUsd(marketCapUsd(m))} cap</span>
            </div>
            <p className="mt-1.5 text-[13px] text-muted">
              paid to holders · {line.amount} {line.symbol}
            </p>
          </>
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-sans text-[26px] font-medium leading-none tracking-[-0.02em] text-ink">
                {compactUsd(marketCapUsd(m))}
              </span>
              <span className="text-[13px] text-muted">{compactUsd(volumeUsd(m))} vol</span>
            </div>
            <p className="mt-1.5 text-[13px] text-muted-2">no fees paid out yet</p>
          </>
        )}

        {/* La progression vers le haut de la courbe. */}
        <div className="mt-4 h-[6px] w-full overflow-hidden rounded-full bg-white/[.08]">
          <div
            className="h-full rounded-full"
            style={{
              width: `${progress}%`,
              backgroundImage:
                "linear-gradient(110deg, #ffd34d 0%, #f5be09 55%, #ecb500 100%)",
            }}
          />
        </div>
        <p className="mt-2 text-[13px] text-muted">
          {graduated ? "Graduated · trading on the reserve" : `${progress.toFixed(1)}% to the cap`}
          {" · "}
          {m.swaps} {m.swaps === 1 ? "trade" : "trades"}
        </p>
      </div>
    </Link>
  );
}

function FirstLaunch({ filtered }: { filtered: boolean }) {
  const top = ORDERED.slice(0, 8);
  return (
    <div className="mt-6 rounded-[24px] bg-panel p-8 sm:p-10">
      <div className="text-center">
        <p className="text-[20px] font-medium text-ink">
          {filtered ? "Nothing on this pair yet" : "No token has launched yet"}
        </p>
        <p className="mx-auto mt-3 max-w-[520px] text-[15px] leading-relaxed text-muted">
          The contracts went live today. Whoever launches first picks from the deepest
          markets on the chain, at the opening valuation, before anyone else is here.
        </p>
      </div>

      <p className="mt-9 text-[12px] font-medium uppercase tracking-[0.14em] text-muted-2">
        Ready to be paired against
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {top.map((a) => (
          <div
            key={a.address}
            className="flex items-center justify-between gap-3 rounded-[12px] bg-black/30 px-4 py-3"
          >
            <span className="flex items-center gap-2.5">
              <TokenIcon symbol={a.symbol} size={20} />
              <span className="text-[14px] font-medium text-ink">{a.symbol}</span>
            </span>
            <span className="text-[12px] text-muted">
              {compactUsd(a.depth1pctUsd)}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[12px] leading-relaxed text-muted-2">
        Depth is the order size that moves that asset&apos;s price by 1%, measured on its
        live pools. Twelve more are listed on the launch page.
      </p>

      <div className="mt-8 flex justify-center">
        <Button href="/launch" variant="gold">
          Launch the first one
        </Button>
      </div>
    </div>
  );
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="mt-6 rounded-[24px] bg-panel p-10 text-center">
      <p className="text-[18px] font-medium text-ink">{title}</p>
      {body ? <p className="mx-auto mt-3 max-w-[460px] text-[15px] text-muted">{body}</p> : null}
    </div>
  );
}
