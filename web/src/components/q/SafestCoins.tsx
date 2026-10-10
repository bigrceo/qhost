"use client";
import Link from "next/link";
import { COPY } from "@/lib/content";
import { useMarkets, marketCapUsd, type Market } from "@/lib/useMarkets";
import { compactUsd } from "@/lib/prices";
import { pairAsset } from "@/lib/pairAssets";
import { TokenImage } from "@/components/app/TokenImage";
import { useQSafe } from "@/lib/useQSafe";

export function ScoreRing({ n, size = 44 }: { n: number; size?: number }) {
  const r = (size - 6) / 2, c = 2 * Math.PI * r;
  const col = n >= 70 ? "var(--ice)" : n >= 35 ? "var(--a)" : "var(--r)";
  return (
    <div className="qring" style={{ width: size, height: size }}>
      <svg width={size} height={size}><circle cx={size / 2} cy={size / 2} r={r} stroke="#ffffff14" strokeWidth="3" fill="none" /><circle cx={size / 2} cy={size / 2} r={r} stroke={col} strokeWidth="3" fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - n / 100)} strokeLinecap="round" /></svg>
      <b>{n}</b>
    </div>
  );
}

export function CoinRow({ m }: { m: Market }) {
  const s = useQSafe(m);
  return (
    <Link href={`/t/${m.token}`} className="card" style={{ display: "grid", gridTemplateColumns: "44px 1fr auto", gap: 14, alignItems: "center", padding: 16 }}>
      <TokenImage uri={m.logoURI} symbol={m.symbol} size={44} />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.name}</div>
        <div className="mono" style={{ fontSize: 12, color: "var(--mute)" }}>${m.symbol} · {compactUsd(marketCapUsd(m))} mc · vs {pairAsset(m.pairAsset)?.symbol ?? "stock"}</div>
      </div>
      <ScoreRing n={s.total} />
    </Link>
  );
}

export function SafestCoins() {
  const { data } = useMarkets(60);
  const list = (data ?? []).slice(0, 6);
  return (
    <section className="sec" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <div className="sec-head"><h2 className="h-l">{COPY.safest.h}</h2><Link href="/coins" className="more">{COPY.safest.more} →</Link></div>
        {list.length === 0 ? (
          <div className="panel" style={{ padding: 28, color: "var(--mute)", fontSize: 14 }}>No coins yet. The first launch lands here with its q-safe score.</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12 }}>
            {list.map((m) => <CoinRow m={m} key={m.token} />)}
          </div>
        )}
      </div>
    </section>
  );
}
