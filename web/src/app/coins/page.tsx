"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { COPY } from "@/lib/content";
import { Scramble } from "@/components/q/Scramble";
import { CoinRow } from "@/components/q/SafestCoins";
import { useMarkets, marketCapUsd, type Market } from "@/lib/useMarkets";
import { useQSafe } from "@/lib/useQSafe";

function Sorted({ list, tab }: { list: Market[]; tab: number }) {
  // scores are fetched per row; for "Safest" / "Wall of shame" we sort by cached score once loaded
  const scored = list.map((m) => ({ m, s: useQSafe(m).total })); // eslint-disable-line react-hooks/rules-of-hooks
  const out = [...scored];
  if (tab === 0) out.sort((a, b) => b.s - a.s);
  if (tab === 1) out.sort((a, b) => Number(b.m.launchedAt - a.m.launchedAt));
  if (tab === 2) out.sort((a, b) => marketCapUsd(b.m) - marketCapUsd(a.m));
  if (tab === 3) out.sort((a, b) => a.s - b.s);
  return <>{out.map(({ m }) => <CoinRow m={m} key={m.token} />)}</>;
}

export default function CoinsPage() {
  const { data, isLoading } = useMarkets(60);
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState("");
  const list = useMemo(() => (data ?? []).filter((m) => !q || m.name.toLowerCase().includes(q.toLowerCase()) || m.symbol.toLowerCase().includes(q.toLowerCase())), [data, q]);
  return (
    <div className="wrap" style={{ padding: "48px 0 80px" }}>
      <Scramble as="h1" className="h-l" text="coins, ranked by what survives." />
      <p className="lede" style={{ marginTop: 16 }}>{COPY.coins.lede}</p>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginTop: 28, flexWrap: "wrap" }}>
        <div className="tabs" style={{ borderBottom: 0 }}>{COPY.coins.tabs.map((t, i) => <button key={t} className={`tab ${i === tab ? "on" : ""}`} onClick={() => setTab(i)}>{t}</button>)}</div>
        <input className="input mono" placeholder="Search coins" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 240, height: 40 }} />
      </div>
      <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
        {isLoading && [0, 1, 2, 3].map((i) => <div className="skel" key={i} style={{ height: 76 }} />)}
        {!isLoading && list.length === 0 && <div className="panel" style={{ padding: 28, color: "var(--mute)" }}>No coins yet. <Link href="/launch" style={{ color: "var(--ink)" }}>Launch the first one →</Link></div>}
        {list.length > 0 && <Sorted list={list} tab={tab} />}
      </div>
    </div>
  );
}
