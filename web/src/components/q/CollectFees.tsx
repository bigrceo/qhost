"use client";
import { useState } from "react";
import { useAccount, usePublicClient, useReadContract, useWriteContract } from "wagmi";
import { Q } from "@/lib/qchain";
import { QLauncherV2Abi } from "@/lib/qabi";
import { CHAIN, explorerTx } from "@/lib/chain";

/** For coins launched through the qHOST launcher: anyone can push the accrued trading fees out to holders, the dev and the protocol. */
export function CollectFees({ token }: { token: `0x${string}` }) {
  const { address, isConnected } = useAccount();
  const client = usePublicClient();
  const { writeContractAsync } = useWriteContract();
  const dev = useReadContract({ address: Q.launcher, abi: QLauncherV2Abi, functionName: "devOf", args: [token], query: { enabled: !!Q.launcher } });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const d = dev.data as string | undefined;
  if (!Q.launcher || !d || /^0x0+$/.test(d)) return null;
  const mine = !!address && address.toLowerCase() === d.toLowerCase();
  async function collect() {
    if (!client || !Q.launcher) return; setBusy(true); setMsg("");
    try {
      const h = await writeContractAsync({ chainId: CHAIN.id, address: Q.launcher, abi: QLauncherV2Abi, functionName: "collect", args: [token] });
      await client.waitForTransactionReceipt({ hash: h });
      setMsg(`fees paid out. ${explorerTx(h)}`);
    } catch (e) { const m = e instanceof Error ? e.message : ""; setMsg(/rejected|denied/i.test(m) ? "cancelled." : "nothing to collect yet, or the call failed."); }
    finally { setBusy(false); }
  }
  return (
    <div className="panel" style={{ padding: 18, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", margin: "16px 0" }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 500 }}>{mine ? "Your trading fees" : "Trading fees"}</div>
        <div className="mono" style={{ fontSize: 11.5, color: "var(--mute)", overflowWrap: "anywhere" }}>launched by {d.slice(0, 6)}…{d.slice(-4)} · one call pays holders, the dev and the protocol</div>
        {msg && <div className="mono" style={{ fontSize: 11.5, color: "var(--ice)", marginTop: 6, overflowWrap: "anywhere" }}>{msg}</div>}
      </div>
      <button className="btn sm pri" disabled={!isConnected || busy} onClick={collect}>{busy ? "collecting…" : isConnected ? "Collect fees" : "Connect to collect"}</button>
    </div>
  );
}
