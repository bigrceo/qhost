"use client";
import { useEffect, useState } from "react";
import { createPublicClient, http, formatEther, parseAbi } from "viem";
import { ELY, ELY_Q } from "./elysium";

const abi = parseAbi(["function canaryDead() view returns (bool)", "function armedCount() view returns (uint256)"]);
type C = { configured: boolean; address?: string; alive: boolean; balance: string; nonce: number; armed: number; checkedAt: number };

/** The Elysium canary, read from the visitor's browser (the Elysium RPC refuses Cloudflare Worker IPs). */
export function useElyCanary() {
  const [c, setC] = useState<C>({ configured: !!ELY_Q.bunker, address: ELY_Q.canary, alive: true, balance: "0", nonce: 0, armed: 0, checkedAt: 0 });
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const b = setInterval(() => setNow(Date.now()), 1000);
    if (!ELY_Q.bunker || !ELY_Q.canary) return () => clearInterval(b);
    const pub = createPublicClient({ transport: http(ELY.rpc) });
    let on = true;
    const load = () => Promise.all([
      pub.getBalance({ address: ELY_Q.canary! }), pub.getTransactionCount({ address: ELY_Q.canary! }),
      pub.readContract({ address: ELY_Q.bunker!, abi, functionName: "canaryDead" }), pub.readContract({ address: ELY_Q.bunker!, abi, functionName: "armedCount" }),
    ]).then(([bal, nonce, dead, armed]) => on && setC({ configured: true, address: ELY_Q.canary, alive: !dead, balance: formatEther(bal), nonce, armed: Number(armed), checkedAt: Date.now() })).catch(() => {});
    load();
    const a = setInterval(load, 30_000);
    return () => { on = false; clearInterval(a); clearInterval(b); };
  }, []);
  const ago = c.checkedAt ? `${Math.max(1, Math.round((now - c.checkedAt) / 1000))}s ago` : "–";
  return { ...c, ago, balance: Number(c.balance || 0).toFixed(3) };
}
