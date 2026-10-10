"use client";

import { use } from "react";
import Link from "next/link";
import { useReadContract } from "wagmi";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Reveal } from "@/components/motion/Reveal";
import { Eyebrow } from "@/components/ui/Button";
import { TokenIcon } from "@/components/app/TokenIcon";
import { TokenImage } from "@/components/app/TokenImage";
import { KaratSwap } from "@/components/app/KaratSwap";
import { RewardReceipt } from "@/components/app/RewardReceipt";
import { KaratLaunchpadAbi, KaratTokenAbi } from "@/lib/abi";
import { TradesFeed, SupplySplit } from "@/components/app/TradesFeed";
import { Holders } from "@/components/app/Holders";
import { LaunchTax } from "@/components/app/LaunchTax";
import { KARAT, UNCONFIGURED, V4, explorerAddress, explorerToken } from "@/lib/chain";
import { NAV } from "@/lib/nav";
import { useMarket, marketCapUsd, volumeUsd } from "@/lib/useMarkets";
import { pairAsset } from "@/lib/pairAssets";
import { compactUsd } from "@/lib/reward";

export default function TokenPage({ params }: { params: Promise<{ addr: string }> }) {
  const { addr } = use(params);
  const token = addr as `0x${string}`;

  // Le launchpad garde la correspondance token -> pool ; le lens fait le reste.
  const poolId = useReadContract({
    address: KARAT.launchpad as `0x${string}`,
    abi: KaratLaunchpadAbi,
    functionName: "poolIdOf",
    args: [token],
    query: { enabled: !UNCONFIGURED },
  });

  const { market } = useMarket(poolId.data as `0x${string}` | undefined);

  // Pour la répartition de supply : ce qui existe encore, et ce qui dort dans
  // le pool. En v4 les tokens de tous les pools vivent dans le singleton.
  const totalSupply = useReadContract({
    address: token,
    abi: KaratTokenAbi,
    functionName: "totalSupply",
    query: { enabled: !UNCONFIGURED, refetchInterval: 20_000 },
  });
  const inPool = useReadContract({
    address: token,
    abi: KaratTokenAbi,
    functionName: "balanceOf",
    args: [V4.poolManager as `0x${string}`],
    query: { enabled: !UNCONFIGURED, refetchInterval: 20_000 },
  });
  const asset = market ? pairAsset(market.pairAsset) : undefined;
  const progress = market ? Math.min(market.curveProgressBps / 100, 100) : 0;
  const graduated = market ? market.graduatedAt !== 0n : false;

  return (
    <>
      <Header nav={NAV} ctaLabel="Launch a token" ctaHref="/launch" wallet />
      <main className="relative isolate px-5 pb-24 pt-[130px] sm:pb-32">
        <div
          aria-hidden
          className="gold-glow-top pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] opacity-50"
        />
        <div className="mx-auto max-w-[1100px]">
          {!market ? (
            <div className="rounded-[24px] bg-panel p-10 text-center">
              <p className="text-[18px] font-medium text-ink">
                {UNCONFIGURED ? "No deployment configured" : "Reading the chain…"}
              </p>
            </div>
          ) : (
            <>
              <Reveal>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-5">
                    <TokenImage uri={market.logoURI} symbol={market.symbol} size={72} />
                    <div>
                      <Eyebrow>{graduated ? "Graduated" : "On the curve"}</Eyebrow>
                      <h1 className="mt-3 text-[34px] sm:text-[48px]">{market.name}</h1>
                      <p className="mt-2 text-[16px] text-muted">
                        ${market.symbol} · paired against{" "}
                        <span className="text-accent">{asset?.symbol}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-full bg-panel-gold px-4 py-2.5">
                    {asset ? <TokenIcon symbol={asset.symbol} size={22} /> : null}
                    <span className="text-[14px] font-medium text-accent">
                      pays holders in {asset?.symbol}
                    </span>
                  </div>
                </div>
              </Reveal>

              <div className="mt-10 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                <div className="space-y-4">
                  <Reveal delay={0.1}>
                    <div className="rounded-[24px] bg-panel p-7 sm:p-8">
                      <div className="grid gap-6 sm:grid-cols-3">
                        <Figure label="Market cap" value={compactUsd(marketCapUsd(market))} hero />
                        <Figure label="Volume" value={compactUsd(volumeUsd(market))} />
                        <Figure
                          label="Trades"
                          value={String(market.swaps)}
                        />
                      </div>

                      <div className="mt-8">
                        <div className="flex items-baseline justify-between">
                          <span className="text-[13px] text-muted">
                            {graduated ? "Past the cap" : "Progress to the cap"}
                          </span>
                          <span className="text-[13px] text-ink">{progress.toFixed(1)}%</span>
                        </div>
                        <div className="mt-3 h-[8px] w-full overflow-hidden rounded-full bg-white/[.08]">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${progress}%`,
                              backgroundImage:
                                "linear-gradient(110deg, #ffd34d 0%, #f5be09 55%, #ecb500 100%)",
                            }}
                          />
                        </div>
                        <p className="mt-3 text-[13px] leading-relaxed text-muted-2">
                          The whole supply sits in the pool as two positions the launchpad
                          cannot decrease. Above the cap, trading continues on the reserve.
                          There is no migration and nothing to unlock.
                        </p>
                      </div>
                    </div>
                  </Reveal>

                  <Reveal delay={0.2}>
                    <TradesFeed market={market} />
                  </Reveal>

                  <Reveal delay={0.25}>
                    <SupplySplit
                      market={market}
                      totalSupply={totalSupply.data as bigint | undefined}
                      inPool={inPool.data as bigint | undefined}
                    />
                  </Reveal>

                  <Reveal delay={0.28}>
                    <Holders market={market} poolManager={V4.poolManager} />
                  </Reveal>

                  <Reveal delay={0.3}>
                    <div className="rounded-[24px] bg-panel p-7 sm:p-8">
                      <p className="text-[14px] font-medium text-muted">Contracts</p>
                      <dl className="mt-4 space-y-3 text-[14px]">
                        <Row label="Token" href={explorerToken(market.token)} value={market.token} />
                        <Row label="Pair asset" href={explorerToken(market.pairAsset)} value={market.pairAsset} />
                        <Row label="Creator" href={explorerAddress(market.creator)} value={market.creator} />
                      </dl>
                      <p className="mt-5 text-[13px] leading-relaxed text-muted-2">
                        Anyone can launch here. A listing is not an endorsement and says
                        nothing about who made this token.{" "}
                        <Link href="/docs#risks" className="text-accent">
                          Read the risks
                        </Link>
                        .
                      </p>
                    </div>
                  </Reveal>
                </div>

                <div className="space-y-4">
                  {/* Rien pendant soixante secondes, puis plus rien : le composant
                      se retire tout seul une fois la taxe retombée. */}
                  <LaunchTax launchedAt={market.launchedAt} feePips={market.feePips} />
                  <Reveal delay={0.15}>
                    <RewardReceipt market={market} />
                  </Reveal>
                  <Reveal delay={0.25}>
                    <KaratSwap market={market} />
                  </Reveal>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
      <Footer bare />
    </>
  );
}

function Figure({ label, value, hero }: { label: string; value: string; hero?: boolean }) {
  return (
    <div>
      <p className="text-[13px] text-muted">{label}</p>
      <p
        className={`mt-2 font-sans text-[28px] font-medium leading-none tracking-[-0.02em] sm:text-[32px] ${
          hero ? "text-gold-gradient" : "text-ink"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function Row({ label, value, href }: { label: string; value: string; href: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd>
        <a href={href} target="_blank" rel="noreferrer" className="font-mono text-[13px] text-accent">
          {value.slice(0, 6)}…{value.slice(-4)}
        </a>
      </dd>
    </div>
  );
}
