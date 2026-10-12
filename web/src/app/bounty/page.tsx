"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Scramble } from "@/components/q/Scramble";
import { CanaryBird } from "@/components/q/CanaryBird";
import { BOUNTY } from "@/lib/bounty";

const RULES = [
  ["The pot", "ETH sitting at one address, on Ethereum and on Robinhood Chain. Its public key is published below. Its private key does not exist anywhere: nobody ever generated one."],
  ["How to win", "Derive the private key from the public key and send the ETH wherever you want. No form, no permission, no claim process. If you can sign, it is yours."],
  ["Why nobody has the key", "The public key was not made from a private key. Its x coordinate is the hash of a sentence. Finding the key behind it is the exact problem a quantum computer is supposed to solve."],
  ["Add to it", "Anyone can send ETH to the address. It only ever goes in. The day it comes out, every elliptic-curve wallet has a problem."],
] as const;

type Reading = { balance: string; ethereum: string; robinhood: string; nonce: number; claimed: boolean; checkedAt: number };

export default function BountyPage() {
  const [r, setR] = useState<Reading | null>(null);
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let on = true;
    const load = () => fetch("/api/bounty").then((x) => x.json()).then((j) => on && setR(j)).catch(() => {});
    load();
    const t = setInterval(load, 30_000);
    return () => { on = false; clearInterval(t); };
  }, []);
  const addr = BOUNTY.address;
  const claimed = !!r?.claimed;
  const balance = r ? Number(r.balance).toFixed(4) : "–";
  async function copy() {
    try { await navigator.clipboard.writeText(addr); setOk(true); setTimeout(() => setOk(false), 1400); } catch { /* clipboard blocked: the address stays selectable */ }
  }
  return (
    <div className="wrap" style={{ padding: "48px 0 80px" }}>
      <Scramble as="h1" className="h-l" text="break the key. keep the ETH." />
      <p className="lede" style={{ marginTop: 16 }}>The qHOST quantum bounty. A wallet nobody has the key to. Its public key is published. Whoever derives the private key takes everything in it.</p>
      <div className="panel" style={{ marginTop: 36, padding: 28, display: "grid", gridTemplateColumns: "minmax(0,1fr) 260px", gap: 28, alignItems: "center" }}>
        <div>
          <div className="mono" style={{ fontSize: 12, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--mute)" }}>in the pot right now</div>
          <div style={{ fontSize: "clamp(48px, 9vw, 96px)", fontWeight: 500, letterSpacing: "-.05em", lineHeight: 1, marginTop: 10 }}>{balance} <span style={{ color: "var(--mute)" }}>ETH</span></div>
          <div className="mono" style={{ fontSize: 13, marginTop: 14, color: claimed ? "#ff5a5f" : "#fc6" }}>● {claimed ? "claimed. the key was derived." : "unclaimed"} <span style={{ color: "var(--mute)" }}>· read from chain</span></div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 22, flexWrap: "wrap" }}>
            <code className="mono" style={{ fontSize: 13, color: "var(--ink2)", wordBreak: "break-all" }}>{addr}</code>
            <button className="btn sm" onClick={copy}>{ok ? "copied" : "copy address"}</button>
          </div>
          <p className="mono" style={{ fontSize: 12, color: "var(--mute)", marginTop: 12 }}>{r ? `${Number(r.ethereum).toFixed(4)} on Ethereum · ${Number(r.robinhood).toFixed(4)} on Robinhood Chain. ` : ""}ETH sent here cannot be taken back, by you or by us.</p>
        </div>
        <CanaryBird dead={claimed} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14, marginTop: 14 }}>
        {RULES.map(([t, p]) => (
          <div key={t} className="card">
            <div style={{ fontSize: 17, fontWeight: 500 }}>{t}</div>
            <p style={{ fontSize: 14.5, color: "var(--ink2)", marginTop: 8, lineHeight: 1.5 }}>{p}</p>
          </div>
        ))}
      </div>
      <div className="panel" style={{ marginTop: 14, padding: 24 }}>
        <h2 className="h-m">verify it yourself.</h2>
        <p style={{ fontSize: 14.5, color: "var(--ink2)", marginTop: 10, lineHeight: 1.5, maxWidth: "72ch" }}>Hash the sentence with the counter using keccak-256 and read the result as an x coordinate on secp256k1. Take the point with even y. Hash that public key and keep the last 20 bytes: you get the address above. Nothing else went in.</p>
        <div className="mono" style={{ display: "grid", gap: 10, marginTop: 16, fontSize: 12.5, color: "var(--ink2)", wordBreak: "break-all" }}>
          <div><span style={{ color: "var(--mute)" }}>sentence </span>&quot;{BOUNTY.seed} {BOUNTY.counter}&quot;</div>
          <div><span style={{ color: "var(--mute)" }}>public key </span>{BOUNTY.publicKey}</div>
          <div><span style={{ color: "var(--mute)" }}>address </span>{BOUNTY.address}</div>
        </div>
      </div>
      <p className="mono" style={{ fontSize: 12, color: "var(--mute)", marginTop: 20, maxWidth: "72ch" }}>The bounty wallet is separate from the canary the bunker contract watches. A move would be a serious signal about elliptic-curve keys, not proof of who built what. <Link href="/tech#limits" style={{ color: "var(--ice)" }}>Read the limits →</Link></p>
      <div style={{ display: "flex", gap: 10, marginTop: 26, flexWrap: "wrap" }}>
        <Link className="btn pri" href="/bunker">Arm your auto-bunker →</Link>
        <Link className="btn" href="/scan">Scan your wallet ⌕</Link>
      </div>
    </div>
  );
}
