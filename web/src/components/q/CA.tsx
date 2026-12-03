"use client";
import { useState } from "react";
import Link from "next/link";
import { ELY_CA, elyAddress } from "@/lib/elysium";

type Row = { chain: string; ca: string; chart: string };
/** The hero and the nav show the Elysium address once it exists. All three coins are listed in <Coins />. */
const rows = (): Row[] => {
  const r: Row[] = [];
  if (ELY_CA) r.push({ chain: "Elysium", ca: ELY_CA, chart: elyAddress(ELY_CA) });
  return r;
};

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  const t = document.createElement("textarea");
  t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
  document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
}

/** Contract addresses, click to copy. Never throws: the address stays visible and selectable. */
export function CA({ compact = false }: { compact?: boolean }) {
  const [ok, setOk] = useState("");
  const list = rows();
  if (!list.length) return compact ? null : <div className="mono" style={{ fontSize: 12, color: "var(--mute)", marginTop: 22 }}>$QHOST on Elysium: no contract address yet. <Link href="/elysium#coin" style={{ color: "var(--ink2)", textDecoration: "underline" }}>all three coins, chain by chain →</Link></div>;
  const copy = async (r: Row) => { try { await copyText(r.ca); setOk(r.chain); setTimeout(() => setOk(""), 1400); } catch { /* clipboard blocked */ } };
  if (compact) {
    return (
      <>
        {list.map((r) => (
          <button key={r.chain} className="ico" onClick={() => copy(r)} title={`${r.chain}: ${r.ca}`} aria-label={`Copy the ${r.chain} contract address`} style={{ width: "auto", padding: "0 11px", borderRadius: 99, whiteSpace: "nowrap" }}>
            {ok === r.chain ? "copied" : "CA"}
          </button>
        ))}
      </>
    );
  }
  return (
    <div style={{ display: "grid", gap: 8, marginTop: 22 }}>
      {list.map((r) => (
        <div className="ca" key={r.chain} style={{ marginTop: 0 }}>
          <span className="ca-l">$QHOST{list.length > 1 ? ` · ${r.chain}` : ""}</span>
          <code className="ca-a">{r.ca}</code>
          <button className="ca-b" onClick={() => copy(r)}>{ok === r.chain ? "copied" : "copy"}</button>
          <a className="ca-b" href={r.chart} target="_blank" rel="noreferrer">explorer ↗</a>
        </div>
      ))}
      <Link href="/elysium#coin" className="mono" style={{ fontSize: 12, color: "var(--mute)" }}>only one contract address on Elysium. the Robinhood Chain and Solana coins are listed here →</Link>
    </div>
  );
}
