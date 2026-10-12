"use client";
import { useState } from "react";
import { BRAND } from "@/lib/brand";

type Row = { chain: string; ca: string; chart: string };
/** One row per chain the token exists on. Solana only appears once its address is set. */
const rows = (): Row[] => {
  const r: Row[] = [];
  if (BRAND.ca) r.push({ chain: "Robinhood Chain", ca: BRAND.ca, chart: `https://dexscreener.com/robinhood/${BRAND.ca}` });
  if (BRAND.caSol) r.push({ chain: "Solana", ca: BRAND.caSol, chart: `https://dexscreener.com/solana/${BRAND.caSol}` });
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
  if (!list.length) return null;
  const copy = async (r: Row) => { try { await copyText(r.ca); setOk(r.chain); setTimeout(() => setOk(""), 1400); } catch { /* clipboard blocked */ } };
  if (compact) {
    return (
      <>
        {list.map((r) => (
          <button key={r.chain} className="ico" onClick={() => copy(r)} title={`${r.chain}: ${r.ca}`} aria-label={`Copy the ${r.chain} contract address`} style={{ width: "auto", padding: "0 11px", borderRadius: 99, whiteSpace: "nowrap" }}>
            {ok === r.chain ? "copied" : list.length > 1 ? (r.chain === "Solana" ? "SOL" : "RH") : "CA"}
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
          <a className="ca-b" href={r.chart} target="_blank" rel="noreferrer">chart ↗</a>
        </div>
      ))}
    </div>
  );
}
