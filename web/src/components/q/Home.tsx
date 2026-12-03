"use client";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import { COPY } from "@/lib/content";
import { Scramble } from "./Scramble";
import { FlipClock } from "./FlipClock";
import { Odometer } from "./Odometer";
import { QubitChip, type ChipState } from "./QubitChip";
import { Ledger } from "./Ledger";
import { CanaryBird } from "./CanaryBird";
import { CA } from "./CA";
import { Coins } from "./Coins";
import { useElyCanary } from "@/lib/useElyCanary";
import { ELY_Q, elyAddress, elyTx } from "@/lib/elysium";
import BUYBACKS from "@/lib/buybacks.json";

/* ---------- hero ---------- */
export function Hero() {
  return (
    <section className="sec" style={{ paddingTop: "clamp(48px, 8vw, 110px)", minHeight: "calc(100vh - 56px)", display: "flex", alignItems: "center" }}>
      <div className="wrap" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.1fr) minmax(0,.9fr)", gap: 40, alignItems: "center" }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 18 }}>{COPY.hero.eyebrow}</div>
          <Scramble as="h1" className="h-hero" text={COPY.hero.h1} />
          <p className="lede" style={{ marginTop: 28 }}>{COPY.hero.lede}</p>
          <div style={{ display: "flex", gap: 10, marginTop: 30, flexWrap: "wrap" }}>
            <Link href="/#vault" className="btn pri">{COPY.hero.cta1} →</Link>
            <Link href="/scan" className="btn">{COPY.hero.cta2} ⌕</Link>
          </div>
          {ELY_Q.deployed && <p style={{ marginTop: 24, fontSize: 13.5, color: "var(--mute)", lineHeight: 2 }}>
            verified contracts <a className="lk" href={elyAddress(ELY_Q.vault!)} target="_blank" rel="noreferrer">QVault ↗</a><a className="lk" href={elyAddress(ELY_Q.identity!)} target="_blank" rel="noreferrer">QIdentity ↗</a><a className="lk" href={elyAddress(ELY_Q.bunker!)} target="_blank" rel="noreferrer">QBunker ↗</a><br />
            proof on chain <a className="lk" href={elyTx(ELY_Q.tx.deposit)} target="_blank" rel="noreferrer">deposit tx ↗</a><a className="lk" href={elyTx(ELY_Q.tx.withdraw)} target="_blank" rel="noreferrer">withdrawal with a hash signature ↗</a><br />
            open source <a className="lk" href="https://github.com/bigrceo/qhost" target="_blank" rel="noreferrer">github.com/bigrceo/qhost ↗</a>
          </p>}
          <CA />
          <p style={{ marginTop: 14, fontSize: 13.5, color: "var(--mute)", lineHeight: 1.7, maxWidth: 620 }}>
            {BUYBACKS.buybacks.length ? "creator fees buy back $Qhost and lock it in a qHOST vault, daily." : "creator fees will buy back $Qhost and lock it in a qHOST vault, daily."}<a className="lk" href="#buybacks">buybacks ↗</a>
          </p>
        </div>
        <div>
          <QubitChip />
          <div className="eyebrow" style={{ textAlign: "center", marginTop: 18 }}>{COPY.hero.hint}</div>
        </div>
      </div>
    </section>
  );
}

/* ---------- clock + stats ---------- */
type WT = { target: number; lastMove: number; lastMoveAt: number };
/** Where each part of qHOST lives, said once and plainly. */
export function Chains() {
  const cell = { padding: "22px 24px" } as const;
  return (
    <section style={{ borderTop: "1px solid var(--line)" }}>
      <div className="wrap chains3">
        <div style={{ ...cell, paddingLeft: 0 }}>
          <div className="label" style={{ color: "var(--ice)" }}>on Elysium</div>
          <div style={{ fontSize: 16, marginTop: 8 }}>vaults for HYPE and ERC-20s · bunker · funded canary</div>
        </div>
        <div style={{ ...cell, borderLeft: "1px solid var(--line)" }}>
          <div className="label">on Robinhood Chain</div>
          <div style={{ fontSize: 16, marginTop: 8, color: "var(--ink2)" }}>launchpad against tokenized stocks · vaults · dev identity</div>
        </div>
        <div style={{ ...cell, borderLeft: "1px solid var(--line)" }}>
          <div className="label">for Solana</div>
          <div style={{ fontSize: 16, marginTop: 8, color: "var(--ink2)" }}>wallet scanner · score cards · leaderboard. no contract of ours</div>
        </div>
      </div>

    </section>
  );
}

export function ClockStrip() {
  const [wt, setWt] = useState<WT | null>(null);
  useEffect(() => { fetch("/api/watchtower").then((r) => r.json()).then(setWt).catch(() => {}); }, []);
  const c = useElyCanary();
  const target = wt?.target ?? Date.UTC(2034, 11, 31);
  return (
    <section style={{ borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)", background: "#00000080" }}>
      <div className="wrap" style={{ padding: "48px 0 36px" }}>
        <div className="eyebrow" style={{ marginBottom: 20 }}>{COPY.clock.label}</div>
        <FlipClock target={target} />
        <div className="mono" style={{ marginTop: 16, fontSize: 12, color: wt?.lastMove ? (wt.lastMove < 0 ? "var(--r)" : "var(--ice)") : "var(--mute)" }}>
          {wt?.lastMove ? `last move: ${Math.abs(wt.lastMove)} day${Math.abs(wt.lastMove) > 1 ? "s" : ""} ${wt.lastMove < 0 ? "closer" : "further"}` : "last move: none yet"}
        </div>
      </div>
      <div style={{ borderTop: "1px solid var(--line)" }}>
        <div className="wrap" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
          {([
            [<Odometer key="a" value={3} />, COPY.stats.contracts, ""],
            [<Odometer key="b" value={34} />, COPY.stats.chains, ""],
            [<Odometer key="c" value={816} />, COPY.stats.bytes, ""],
            ...(Number(c.balance) > 0 ? [[<Odometer key="d" value={Number(c.balance)} decimals={2} suffix=" HYPE" />, COPY.stats.canary, ""]] : []),
          ] as [React.ReactNode, string, string][]).map(([n, l, note], i) => (

            <div key={i} style={{ padding: "26px 0", borderLeft: i ? "1px solid var(--line)" : undefined, paddingLeft: i ? 22 : 0 }}>
              <div>{n}</div>
              <div style={{ fontSize: 13, color: "var(--mute)", marginTop: 6 }}>{l}</div>
              {note && <div className="mono" style={{ fontSize: 10.5, color: "var(--mute)", marginTop: 4 }}>{note}</div>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- scroll story ---------- */
export function Story() {
  const [i, setI] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) setI(Number((e.target as HTMLElement).dataset.i)); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  const step = COPY.story[i];
  return (
    <section className="story" style={{ position: "relative" }}>
      <div className="wrap" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 40 }}>
        <div>
          {COPY.story.map((s, k) => (
            <div key={k} data-i={k} ref={(el) => { refs.current[k] = el; }} style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", opacity: i === k ? 1 : 0.25, transition: "opacity .5s" }}>
              <h2 className="h-xl" style={{ whiteSpace: "pre-line" }}>{s.h}</h2>
              <p className="lede" style={{ marginTop: 22 }}>{s.p}</p>
            </div>
          ))}
        </div>
        <div style={{ position: "sticky", top: 56, height: "calc(100vh - 56px)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "relative", width: "100%", maxWidth: 440 }}>
            <QubitChip state={step.state as ChipState} interactive={false} />
            <div style={{ position: "absolute", right: -10, bottom: 20 }}><Ledger state={step.state as ChipState} tag={step.tag} /></div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- spec tabs ---------- */
function HashChain({ t }: { t: number }) {
  return (
    <div style={{ display: "grid", gap: 14 }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const pos = ((t * 13 + i * 37) % 80) + 10;
        return (
          <div className="hc" key={i}><span>s{i}</span><div className="track"><span className="dot" style={{ left: `${pos}%` }} /></div><span>p{i}</span></div>
        );
      })}
      <div className="mono" style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--mute)", marginTop: 4 }}>
        <span>secret</span><span style={{ color: "var(--ice)" }}>● signature reveals this point</span><span>public end, after 255 hashes</span>
      </div>
    </div>
  );
}
function MerkleViz() {
  const rows = [1, 2, 4, 8];
  return (
    <div style={{ display: "grid", gap: 12, justifyItems: "center" }}>
      {rows.map((n, r) => (
        <div key={r} style={{ display: "flex", gap: 8 }}>
          {Array.from({ length: n }).map((_, i) => <span key={i} style={{ width: 22, height: 10, borderRadius: 3, background: r === 3 && i === 5 ? "var(--ice)" : "#3a3d42", boxShadow: r === 3 && i === 5 ? "0 0 10px var(--ice)" : undefined }} />)}
        </div>
      ))}
      <div className="mono" style={{ fontSize: 11, color: "var(--mute)", marginTop: 4 }}>one leaf signs, its path is checked up to the root</div>
    </div>
  );
}
export function Spec() {
  const [k, setK] = useState(0);
  const [t, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((x) => x + 1), 1800); return () => clearInterval(id); }, []);
  const tab = COPY.spec.tabs[k];
  const c = useElyCanary();
  return (
    <section className="sec" id="spec">
      <div className="wrap">
        <div className="sec-head">
          <h2 className="h-l">{COPY.spec.h}</h2>
          <Link href="/tech" className="more">{COPY.spec.more} →</Link>
        </div>
        <div className="panel">
          <div className="tabs" style={{ padding: "0 10px" }}>
            {COPY.spec.tabs.map((x, i) => <button key={x.k} className={`tab ${i === k ? "on" : ""}`} onClick={() => setK(i)}>{x.k}</button>)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 36, padding: "36px 28px" }}>
            <div>
              <h3 className="h-m">{k === 2 ? (c.alive ? tab.h : COPY.canary.dead) : tab.h}</h3>
              <p className="lede" style={{ marginTop: 16, fontSize: 16 }}>{tab.p}</p>
              <ul style={{ margin: "18px 0 0", padding: 0, listStyle: "none", display: "grid", gap: 8 }}>
                {tab.bullets.map((b) => <li key={b} className="mono" style={{ fontSize: 12.5, color: "var(--ink2)" }}>▸ {b}</li>)}
              </ul>
            </div>
            <div className="panel2" style={{ padding: 24, display: "grid", alignContent: "center" }}>
              {k === 0 && <HashChain t={t} />}
              {k === 1 && <MerkleViz />}
              {k === 2 && <div className="canary"><CanaryBird dead={!c.alive} /><div className="mono" style={{ fontSize: 12.5, color: "var(--ink2)" }}>holds <b style={{ color: "var(--ink)" }}>{c.balance} HYPE</b><br />nonce {c.nonce} · checked {c.ago}</div></div>}
              {k === 3 && <div style={{ display: "grid", gap: 10 }}><div className="skel" style={{ height: 14, width: "70%" }} /><div className="skel" style={{ height: 14, width: "40%" }} /><div className="mono" style={{ fontSize: 12, color: "var(--ice)" }}>▣ sealed · 0 elliptic-curve keys behind this balance</div></div>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- canary & bunker ---------- */
export function CanarySection() {
  const c = useElyCanary();
  return (
    <section className="sec" id="canary">
      <div className="wrap" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 40, alignItems: "center" }}>
        <div>
          <h2 className="h-l" style={{ whiteSpace: "pre-line" }}>{COPY.canary.h}</h2>
          <p className="lede" style={{ marginTop: 20 }}>{COPY.canary.p1}</p>
          <p className="lede" style={{ marginTop: 14 }}>{COPY.canary.p2}</p>
          <div style={{ display: "flex", gap: 10, marginTop: 24, flexWrap: "wrap" }}>
            <Link href="/#canary" className="btn pri">{COPY.canary.cta1} →</Link>
            <Link href="/#vault" className="btn">{COPY.canary.cta2} ▣</Link>
          </div>
        </div>
        <div className="panel" style={{ padding: 28 }}>
          <div className="canary">
            <CanaryBird dead={!c.alive} />
            <div>
              <h3 className="h-m" style={{ fontSize: 22, color: c.alive ? undefined : "var(--r)" }}>{!c.configured ? "Not deployed on Elysium yet." : c.alive ? COPY.canary.alive : COPY.canary.dead}</h3>
              <p style={{ color: "var(--ink2)", fontSize: 14, margin: "10px 0 0" }}>{COPY.canary.desc}</p>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginTop: 22 }}>
            {[[COPY.canary.holds, `${c.balance} HYPE`], [COPY.canary.armed, String(c.armed)], [COPY.canary.checked, c.ago]].map(([l, x]) => (
              <div key={l}><div className="label" style={{ textTransform: "none", letterSpacing: 0 }}>{l}</div><div className="mono" style={{ fontSize: 16, marginTop: 4 }}>{x}</div></div>
            ))}
          </div>
          {c.address && ELY_Q.canary && <a className="mono" href={elyAddress(c.address)} target="_blank" rel="noreferrer" style={{ display: "block", marginTop: 16, fontSize: 11, color: "var(--mute)" }}>canary {c.address.slice(0, 10)}…{c.address.slice(-6)} ↗</a>}
        </div>
      </div>
    </section>
  );
}

/* ---------- the older coins, stated at the bottom ---------- */
export function OlderCoins() {
  return <section style={{ borderTop: "1px solid var(--line)", padding: "34px 0" }}><div className="wrap"><div className="label" style={{ marginBottom: 12 }}>Older $QHOST tokens</div><Coins /></div></section>;
}

/* ---------- outro ---------- */
export function Outro() {
  return (
    <section className="sec" style={{ textAlign: "center" }}>
      <div className="wrap" style={{ display: "grid", justifyItems: "center" }}>
        <div style={{ width: 200, marginBottom: 30 }}><QubitChip interactive={false} size={200} /></div>
        <h2 className="h-hero" style={{ fontSize: "clamp(40px,6.5vw,84px)" }}>{COPY.outro.h[0]}<span style={{ background: "linear-gradient(90deg, #fff, var(--ice))", WebkitBackgroundClip: "text", color: "transparent" }}>{COPY.outro.h[1]}</span></h2>
        <p className="lede" style={{ marginTop: 22, textAlign: "center" }}>{COPY.outro.p}</p>
        <p className="mono" style={{ fontSize: 12, color: "var(--mute)", maxWidth: 48 + "ch", marginTop: 10 }}>{COPY.outro.note}</p>
        <Link href="/launch" className="btn pri" style={{ marginTop: 26 }}>{COPY.outro.cta} →</Link>
      </div>
    </section>
  );
}
