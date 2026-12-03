"use client";
import { useEffect, useState } from "react";
import { createPublicClient, http, formatEther, parseAbi } from "viem";
import { ELY, ELY_Q, elyAddress } from "@/lib/elysium";

const abi = parseAbi(["function canaryDead() view returns (bool)", "function baseline() view returns (uint256)", "function armedCount() view returns (uint256)"]);

/** Canary state on Elysium, read by the visitor's browser from the chain. No server in between. */
export function ElyCanary() {
  const [s, setS] = useState<{ bal: bigint; nonce: number; dead: boolean; baseline: bigint; armed: bigint } | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (!ELY_Q.bunker || !ELY_Q.canary) return;
    const pub = createPublicClient({ transport: http(ELY.rpc) });
    let on = true;
    const load = () => Promise.all([
      pub.getBalance({ address: ELY_Q.canary! }), pub.getTransactionCount({ address: ELY_Q.canary! }),
      pub.readContract({ address: ELY_Q.bunker!, abi, functionName: "canaryDead" }), pub.readContract({ address: ELY_Q.bunker!, abi, functionName: "baseline" }), pub.readContract({ address: ELY_Q.bunker!, abi, functionName: "armedCount" }),
    ]).then(([bal, nonce, dead, baseline, armed]) => { if (on) { setS({ bal, nonce, dead, baseline, armed }); setErr(false); } }).catch(() => on && setErr(true));
    load(); const id = setInterval(load, 30_000);
    return () => { on = false; clearInterval(id); };
  }, []);
  if (!ELY_Q.bunker) return <div className="panel" style={{ padding: 20, color: "var(--ink2)" }}>QBunker is not deployed on Elysium yet.</div>;
  const cell = (l: string, v: string) => <div key={l}><div className="label" style={{ textTransform: "none", letterSpacing: 0 }}>{l}</div><div className="mono" style={{ fontSize: 16, marginTop: 4 }}>{v}</div></div>;
  return (
    <div className="panel" style={{ padding: 22 }}>
      <div className="h-m" style={{ fontSize: 22, color: s?.dead ? "var(--r)" : undefined }}>{!s ? (err ? "Could not reach the Elysium RPC." : "Reading the chain…") : s.dead ? "The canary is dead." : "The canary is alive."}</div>
      {s && <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginTop: 18 }}>
        {cell("holds", `${Number(formatEther(s.bal)).toFixed(4)} HYPE`)}{cell("baseline", `${Number(formatEther(s.baseline)).toFixed(4)} HYPE`)}{cell("signed txs", String(s.nonce))}{cell("escapes armed", String(s.armed))}
      </div>}
      <a className="mono" href={elyAddress(ELY_Q.canary!)} target="_blank" rel="noreferrer" style={{ display: "block", marginTop: 14, fontSize: 11, color: "var(--mute)" }}>canary {ELY_Q.canary} ↗</a>
    </div>
  );
}
