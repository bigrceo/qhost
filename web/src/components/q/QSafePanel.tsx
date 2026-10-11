"use client";
import type { Market } from "@/lib/useMarkets";
import { useQSafe } from "@/lib/useQSafe";
import { ScoreRing } from "./SafestCoins";

/** The coin's q-safe score with its three parts, on the coin page. */
export function QSafePanel({ m }: { m: Market }) {
  const s = useQSafe(m);
  const parts: [string, number, number][] = [["dev vault open", s.vault, 35], ["fees swept into the vault", s.fees, 40], ["top holders with a vault", s.holders, 25]];
  const share = `https://x.com/intent/post?text=${encodeURIComponent(`$${m.symbol} is ${s.total}/100 q-safe on qHOST, the first quantum-resistant launchpad on Robinhood Chain.\n\nhttps://qhost.world/t/${m.token}`)}`;
  return (
    <div className="panel" style={{ padding: 18, margin: "16px 0" }}>
      <div style={{ display: "flex", gap: 14, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <ScoreRing n={s.total} size={56} />
          <div><div style={{ fontSize: 15, fontWeight: 500 }}>q-safe score</div><div className="mono" style={{ fontSize: 11.5, color: "var(--mute)" }}>how much of this coin sits behind hash-based keys</div></div>
        </div>
        <a className="btn sm" href={share} target="_blank" rel="noreferrer">Share score</a>
      </div>
      <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
        {parts.map(([l, v, max]) => (
          <div key={l} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10, alignItems: "center", fontSize: 12.5 }}>
            <div><div className="mono" style={{ color: "var(--ink2)", marginBottom: 4 }}>{l}</div><div style={{ height: 5, borderRadius: 5, background: "#ffffff12", overflow: "hidden" }}><div style={{ width: `${(v / max) * 100}%`, height: "100%", background: "var(--ice)" }} /></div></div>
            <span className="mono" style={{ color: "var(--mute)" }}>{v}/{max}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
