"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useMarkets, marketCapUsd, volumeUsd, type Market } from "@/lib/useMarkets";
import { compactUsd } from "@/lib/prices";
import { pairAsset } from "@/lib/pairAssets";
import { TokenImage } from "@/components/app/TokenImage";

const age = (t: bigint, now: number) => {
  const s = Math.max(1, Math.floor(now / 1000 - Number(t)));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};
const logo = (u: string) => u.split("#")[0];

/** The pulse of the launchpad: newest coins first, read straight from the chain every few seconds. */
export function LiveCoins() {
  const { data, isLoading } = useMarkets(60);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const list: Market[] = [...(data ?? [])].sort((a, b) => Number(b.launchedAt - a.launchedAt)).slice(0, 8);
  const king: Market | undefined = [...(data ?? [])].sort((a, b) => marketCapUsd(b) - marketCapUsd(a))[0];
  return (
    <section className="sec" style={{ paddingBottom: 0 }}>
      <div className="wrap">
        <div className="sec-head">
          <h2 className="h-l">live on the launchpad</h2>
          <span className="chip" style={{ color: "#8ef0b4", borderColor: "#8ef0b455", background: "#8ef0b414" }}><span style={{ width: 7, height: 7, borderRadius: 7, background: "#8ef0b4", boxShadow: "0 0 8px #8ef0b4" }} /> read from chain</span>
        </div>
        {isLoading && <div style={{ display: "grid", gap: 10 }}>{[0, 1, 2].map((i) => <div key={i} className="skel" style={{ height: 68 }} />)}</div>}
        {!isLoading && list.length === 0 && <div className="panel" style={{ padding: 26, color: "var(--mute)" }}>No coins yet. <Link href="/launch" style={{ color: "var(--ink)" }}>Launch the first one →</Link></div>}
        {king && (
          <Link href={`/t/${king.token}`} className="card king">
            <span className="king-tag">♛ king of the hill</span>
            <TokenImage uri={logo(king.logoURI)} symbol={king.symbol} size={56} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 20, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{king.name} <span className="mono" style={{ fontSize: 13, color: "var(--ice)", marginLeft: 6 }}>${king.symbol}</span></div>
              <div className="mono" style={{ fontSize: 12, color: "var(--mute)" }}>highest market cap on the launchpad · {king.swaps} trades</div>
            </div>
            <div className="live-num"><b style={{ fontSize: 20 }}>{compactUsd(marketCapUsd(king))}</b><span>market cap</span></div>
          </Link>
        )}
        <div style={{ display: "grid", gap: 10 }}>
          {list.map((m) => (
            <Link key={m.token} href={`/t/${m.token}`} className="card live-row">
              <TokenImage uri={logo(m.logoURI)} symbol={m.symbol} size={44} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.name} <span className="mono" style={{ fontSize: 12.5, color: "var(--ice)", marginLeft: 6 }}>${m.symbol}</span></div>
                <div className="mono" style={{ fontSize: 12, color: "var(--mute)" }}>launched {age(m.launchedAt, now)} · vs {pairAsset(m.pairAsset)?.symbol ?? "stock"}</div>
              </div>
              <div className="live-num"><b>{compactUsd(marketCapUsd(m))}</b><span>market cap</span></div>
              <div className="live-num hide-s"><b>{compactUsd(volumeUsd(m))}</b><span>volume</span></div>
              <div className="live-num hide-s"><b>{m.swaps}</b><span>trades</span></div>
            </Link>
          ))}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
          <Link href="/launch" className="btn pri">Launch a coin →</Link>
          <Link href="/coins" className="btn">All coins</Link>
        </div>
      </div>
    </section>
  );
}
