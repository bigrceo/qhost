"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Scramble } from "@/components/q/Scramble";
import { ScoreRing } from "@/components/q/SafestCoins";

type Row = { address: string; score: number; usd: number; sol: number; t: number };

export default function BoardPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => { const load = () => fetch("/api/board").then((r) => r.json()).then((j) => setRows(j.rows ?? [])).catch(() => setRows([])); load(); const id = setInterval(load, 30_000); return () => clearInterval(id); }, []);
  return (
    <div className="wrap" style={{ padding: "48px 0 80px", maxWidth: 900 }}>
      <Scramble as="h1" className="h-l" text="the q-day leaderboard." />
      <p className="lede" style={{ marginTop: 16 }}>The most exposed Solana wallets, ranked by what a quantum computer could take. Wallets are added by whoever scanned them, and every entry is re-read from the chain by our server.</p>
      <div style={{ display: "grid", gap: 10, marginTop: 28 }}>
        {rows === null && [0, 1, 2].map((i) => <div key={i} className="skel" style={{ height: 68 }} />)}
        {rows?.length === 0 && <div className="panel" style={{ padding: 26, color: "var(--mute)" }}>Nobody on the board yet. <Link href="/scan" style={{ color: "var(--ink)" }}>Scan a wallet and add it →</Link></div>}
        {rows?.map((r, i) => (
          <a key={r.address} className="card live-row" style={{ gridTemplateColumns: "44px 44px minmax(0,1fr) auto" }} href={`https://solscan.io/account/${r.address}`} target="_blank" rel="noreferrer">
            <span className="mono" style={{ fontSize: 18, color: i < 3 ? "var(--ice)" : "var(--mute)" }}>#{i + 1}</span>
            <ScoreRing n={r.score} />
            <div style={{ minWidth: 0 }}><div className="mono" style={{ fontSize: 14 }}>{r.address.slice(0, 6)}…{r.address.slice(-6)}</div><div className="mono" style={{ fontSize: 12, color: "var(--mute)" }}>{r.sol.toLocaleString("en-US", { maximumFractionDigits: 2 })} SOL</div></div>
            <div className="live-num"><b>${r.usd.toLocaleString("en-US")}</b><span>at risk on q-day</span></div>
          </a>
        ))}
      </div>
      <div style={{ marginTop: 22 }}><Link href="/scan" className="btn pri">Scan a wallet →</Link></div>
    </div>
  );
}
