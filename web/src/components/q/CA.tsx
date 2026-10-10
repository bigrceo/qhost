"use client";
import { useState } from "react";
import { BRAND } from "@/lib/brand";

/** Contract address, click to copy. Never throws: falls back to selecting the text. */
export function CA({ compact = false }: { compact?: boolean }) {
  const [ok, setOk] = useState(false);
  const ca = BRAND.ca;
  if (!ca) return null;
  async function copy() {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(ca);
      else {
        const t = document.createElement("textarea");
        t.value = ca; t.style.position = "fixed"; t.style.opacity = "0";
        document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
      }
      setOk(true); setTimeout(() => setOk(false), 1400);
    } catch { /* clipboard blocked: the address stays visible and selectable */ }
  }
  if (compact) return <button className="ico" onClick={copy} title={ca} aria-label="Copy contract address" style={{ width: "auto", padding: "0 12px", borderRadius: 99 }}>{ok ? "copied" : "CA"}</button>;
  return (
    <div className="ca">
      <span className="ca-l">$QHOST</span>
      <code className="ca-a">{ca}</code>
      <button className="ca-b" onClick={copy}>{ok ? "copied" : "copy"}</button>
      <a className="ca-b" href={`https://dexscreener.com/robinhood/${ca}`} target="_blank" rel="noreferrer">chart ↗</a>
    </div>
  );
}
