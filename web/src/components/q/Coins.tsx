"use client";
import { useState } from "react";
import { BRAND } from "@/lib/brand";
import { ELY_CA, elyAddress } from "@/lib/elysium";

/** Every $QHOST that exists, one row per chain. Nothing is left out. */
export function coinRows() {
  return [
    { chain: "Elysium", ca: ELY_CA ?? "", since: ELY_CA ? "launched on Montra" : "not launched yet", link: ELY_CA ? elyAddress(ELY_CA) : "", linkLabel: "explorer" },
    { chain: "Robinhood Chain", ca: BRAND.ca, since: "since Oct 10, 2026", link: `https://dexscreener.com/robinhood/${BRAND.ca}`, linkLabel: "chart" },
    { chain: "Solana", ca: BRAND.caSol, since: "since Oct 13, 2026 · pump.fun", link: BRAND.caSol ? `https://solscan.io/token/${BRAND.caSol}` : "", linkLabel: "solscan" },
  ];
}

export function Coins({ note = true }: { note?: boolean }) {
  const [ok, setOk] = useState("");
  const copy = async (chain: string, ca: string) => { try { await navigator.clipboard.writeText(ca); setOk(chain); setTimeout(() => setOk(""), 1400); } catch { /* the address stays selectable */ } };
  return (
    <div>
      <div className="ctab">
        {coinRows().map((r) => (
          <div key={r.chain} className="coinrow">
            <b>{r.chain}</b>
            <span>
              {r.ca ? <code style={{ userSelect: "all", overflowWrap: "anywhere" }}>{r.ca}</code> : <i style={{ fontStyle: "normal", color: "var(--a)" }}>no contract address yet. any $QHOST you find on {r.chain} before this line is filled is not ours.</i>}
              <em>{r.since}</em>
            </span>
            <span className="coinact">
              {r.ca && <button className="ca-b" onClick={() => copy(r.chain, r.ca)}>{ok === r.chain ? "copied" : "copy"}</button>}
              {r.link && <a className="ca-b" href={r.link} target="_blank" rel="noreferrer">{r.linkLabel} ↗</a>}
            </span>
          </div>
        ))}
      </div>
      {note && <p className="mono" style={{ fontSize: 11.5, color: "var(--mute)", marginTop: 12, maxWidth: "78ch" }}>three separate tokens, one per chain, all launched by the same team. there is no bridge between them and none converts into another. the contracts that hold funds are the vaults, not the coins.</p>}
    </div>
  );
}
