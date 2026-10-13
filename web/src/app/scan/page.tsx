"use client";
import { useState } from "react";
import Link from "next/link";
import { isAddress } from "viem";
import { useAccount } from "wagmi";
import { COPY } from "@/lib/content";
import { Scramble } from "@/components/q/Scramble";
import { ScoreRing } from "@/components/q/SafestCoins";
import { Crack } from "@/components/q/Crack";
import { isSolanaAddress, scanSolana, type SolScan } from "@/lib/solscan";
import { downloadScoreCard } from "@/lib/scorecard";

type Scan = { address: string; isContract: boolean; eth: number; ethUsd: number; held: { symbol: string; amount: number; usd: number }[]; totalUsd: number; nonce: number; keyPublic: boolean; firstSigned: number | null; ageDays: number; score: number; verdict: string };

export default function ScanPage() {
  const { address } = useAccount();
  const [tab, setTab] = useState(0);
  const [addr, setAddr] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<Scan | null>(null);
  const [sol, setSol] = useState<SolScan | null>(null);
  const [rank, setRank] = useState("");
  async function run(a = addr) {
    setErr(""); setRes(null); setSol(null);
    if (isSolanaAddress(a)) {
      setBusy(true);
      try { setSol(await scanSolana(a)); } catch { setErr("The Solana node did not answer. Try again in a few seconds."); } finally { setBusy(false); }
      return;
    }
    if (!isAddress(a)) { setErr("That is not a Solana or Robinhood Chain address."); return; }
    setBusy(true);
    try {
      const r = await fetch(`/api/scan/${a}`); const j = await r.json().catch(() => ({ error: "The chain did not answer in time. Try again in a few seconds." }));
      if (!r.ok) throw new Error(j.error || "The request took too long. Please try again.");
      setRes(j);
      if (j.totalUsd > 10_000 && j.score >= 60) fetch("/api/log", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "ALRT", text: `scanned a wallet holding $${Math.round(j.totalUsd).toLocaleString("en-US")}: ${j.score}/100 exposed, no vault` }) }).catch(() => {});
    } catch (e) { setErr(e instanceof Error ? e.message : "Scan failed."); } finally { setBusy(false); }
  }
  return (
    <div className="wrap" style={{ padding: "48px 0 80px", maxWidth: 820 }}>
      <div className="tabs" style={{ marginBottom: 28 }}>{COPY.scan.tabs.map((t, i) => <button key={t} className={`tab ${i === tab ? "on" : ""}`} onClick={() => setTab(i)}>{t}</button>)}</div>
      {tab === 1 ? <Crack /> : (
        <>
          <Scramble as="h1" className="h-l" text="how exposed are you?" />
          <p className="lede" style={{ marginTop: 16 }}>{COPY.scan.lede}</p>
          <form style={{ display: "flex", gap: 10, marginTop: 24 }} onSubmit={(e) => { e.preventDefault(); run(); }}>
            <input className="input mono" placeholder="Solana or Robinhood Chain wallet address" value={addr} onChange={(e) => setAddr(e.target.value.trim())} />
            <button className="btn pri" disabled={busy}>{busy ? "reading…" : "Scan ⌕"}</button>
          </form>
          {address && !addr && <button className="mono" style={{ fontSize: 12, color: "var(--mute)", marginTop: 10, textDecoration: "underline" }} onClick={() => { setAddr(address); run(address); }}>scan my connected wallet</button>}
          <div className="mono" style={{ fontSize: 11.5, color: "var(--mute)", marginTop: 10 }}>a public address only. never a seed phrase, a private key or a vault backup.</div>
          {err && <div style={{ color: "var(--r)", marginTop: 14 }}>{err}</div>}
          {sol && (
            <div className="panel seal" style={{ padding: 26, marginTop: 28 }}>
              <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
                <ScoreRing n={sol.score} size={72} />
                <div style={{ minWidth: 0 }}>
                  <div className="h-m" style={{ fontSize: 24 }}>{sol.score}/100 {sol.verdict}</div>
                  <div className="mono" style={{ fontSize: 12, color: "var(--mute)", marginTop: 4, overflowWrap: "anywhere" }}>{sol.address} · Solana</div>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 14, marginTop: 24 }}>
                {[["holds", `${sol.sol.toLocaleString("en-US", { maximumFractionDigits: 4 })} SOL`], ["at risk on q-day", `$${Math.round(sol.totalUsd).toLocaleString("en-US")}`], ["public key", "this address is the key itself"], ["first seen", sol.firstSeen ? `${new Date(sol.firstSeen).toLocaleDateString("en-US", { month: "short", year: "numeric" })}${sol.txsCapped ? " or earlier" : ""}` : "never used"], ["transactions", sol.txsCapped ? "1,000+" : String(sol.txs)]].map(([l, v]) => (
                  <div key={l} className="panel2" style={{ padding: 14 }}><div className="label" style={{ textTransform: "none", letterSpacing: 0 }}>{l}</div><div className="mono" style={{ fontSize: 14, marginTop: 6 }}>{v}</div></div>
                ))}
              </div>
              <p style={{ fontSize: 13.5, color: "var(--ink2)", marginTop: 20 }}>On Solana your address is your ed25519 public key. There is nothing to reveal later: it has been public since the first time anything was sent to it. On q-day, whoever derives the private key first can take what it holds.</p>
              <p className="mono" style={{ fontSize: 11.5, color: "var(--mute)", marginTop: 8 }}>counts SOL only. token balances are not read yet, so the real exposure can be higher.</p>
              <div style={{ display: "flex", gap: 8, marginTop: 18, flexWrap: "wrap" }}>
                <a className="btn pri" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(`my Solana wallet is ${sol.score}/100 exposed on q-day according to @qhostworld. scan yours: https://qhost.world/scan`)}`}>Share my score</a>
                {process.env.NEXT_PUBLIC_BOARD === "1" && <button className="btn" onClick={async () => { setRank("adding…"); const r = await fetch("/api/board", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address: sol.address }) }).then((x) => x.json()).catch(() => null); setRank(r?.ok ? `on the board, rank #${r.rank}` : "could not add it, try again"); }}>{rank || "Add to the leaderboard"}</button>}
                <button className="btn" onClick={() => downloadScoreCard({ score: sol.score, verdict: sol.verdict, chain: "Solana", address: sol.address, holds: `${sol.sol.toLocaleString("en-US", { maximumFractionDigits: 2 })} SOL` })}>Download score card</button>
              </div>
            </div>
          )}
          {res && (
            <div className="panel seal" style={{ padding: 26, marginTop: 28 }}>
              <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
                <ScoreRing n={res.score} size={72} />
                <div>
                  <div className="h-m" style={{ fontSize: 24 }}>{res.score}/100 {res.verdict}</div>
                  <div className="mono" style={{ fontSize: 12, color: "var(--mute)", marginTop: 4 }}>{res.address}</div>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 14, marginTop: 24 }}>
                {[["holds", `${res.eth.toFixed(4)} ETH`], ["stocks", res.held.length ? res.held.map((h) => `${h.amount.toFixed(2)} ${h.symbol}`).join(" · ") : "none"], ["at risk on q-day", `$${Math.round(res.totalUsd).toLocaleString("en-US")}`], ["public key", res.isContract ? "contract" : res.keyPublic ? `on chain since ${res.firstSigned ? new Date(res.firstSigned).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "its first signature"}` : "not yet revealed"], ["signatures", String(res.nonce)]].map(([l, v]) => (
                  <div key={l} className="panel2" style={{ padding: 14 }}><div className="label" style={{ textTransform: "none", letterSpacing: 0 }}>{l}</div><div className="mono" style={{ fontSize: 14, marginTop: 6 }}>{v}</div></div>
                ))}
              </div>
              <p style={{ fontSize: 13.5, color: "var(--ink2)", marginTop: 20 }}>
                {res.isContract ? "This is a contract, not a wallet. Its security depends on its code, not on an elliptic-curve key." :
                  res.keyPublic ? "This wallet has signed, so its public key is on chain forever. On q-day, everything it holds can be taken by whoever derives the private key first." :
                    "This wallet has only ever received. Its public key is not on chain yet, which buys time, until the first time it signs."}
              </p>
              <div style={{ display: "flex", gap: 8, marginTop: 18, flexWrap: "wrap" }}>
                <Link href="/bunker?tab=auto" className="btn pri">Arm auto-bunker →</Link>
                <Link href="/bunker?tab=now" className="btn">Bunker mode ▣</Link>
                <button className="btn" onClick={() => downloadScoreCard({ score: res.score, verdict: res.verdict, chain: "Robinhood Chain", address: res.address, holds: `${res.eth.toFixed(3)} ETH` })}>Download score card</button>
                <a className="btn" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(`my wallet is ${res.score}/100 exposed on q-day according to @qHOSTx. scan yours: https://qhost.world/scan`)}`}>Share</a>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
