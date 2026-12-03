"use client";
/**
 * The vault on Elysium. Reads go straight from the browser to the Elysium RPC; writes go
 * through the injected wallet. It does not use the site's wagmi config, which stays
 * Robinhood-only, so nothing on the other pages changes.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { createPublicClient, createWalletClient, custom, http, defineChain, formatEther, parseEther, type Hex } from "viem";
import { ELY, ELY_Q, elyTx } from "@/lib/elysium";
import { QVaultAbi } from "@/lib/qabi";
import { ensureKeyring, loadKeyring, newVault, signWithdraw, markSpent, exportBackup, type Keyring, type VaultRec } from "@/lib/keyring";

const ZERO = "0x0000000000000000000000000000000000000000" as const;
const chain = defineChain({ id: ELY.id, name: ELY.name, nativeCurrency: { name: "HYPE", symbol: "HYPE", decimals: 18 }, rpcUrls: { default: { http: [ELY.rpc] } }, blockExplorers: { default: { name: "Elysium explorer", url: ELY.explorer } } });
const pub = createPublicClient({ chain, transport: http(ELY.rpc) });
type Eth = { request(a: { method: string; params?: unknown[] }): Promise<unknown> };
type Sig = readonly [Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex];
const eth = () => (typeof window === "undefined" ? undefined : (window as unknown as { ethereum?: Eth }).ethereum);
const short = (e: unknown) => (e instanceof Error ? e.message.split("\n")[0].slice(0, 180) : "failed");

async function onElysium(p: Eth) {
  try { await p.request({ method: "wallet_switchEthereumChain", params: [{ chainId: ELY.hexId }] }); }
  catch {
    await p.request({ method: "wallet_addEthereumChain", params: [{ chainId: ELY.hexId, chainName: ELY.name, nativeCurrency: { name: "HYPE", symbol: "HYPE", decimals: 18 }, rpcUrls: [ELY.rpc], blockExplorerUrls: [ELY.explorer] }] });
  }
}

export function ElyVault() {
  const V = ELY_Q.vault;
  const [acct, setAcct] = useState<Hex | "">("");
  const [k, setK] = useState<Keyring | null>(null);
  const [bal, setBal] = useState<Record<string, bigint>>({});
  const [amt, setAmt] = useState("0.01");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ text: string; tx?: string } | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => { const f = () => setK(loadKeyring()); f(); window.addEventListener("qhost:keyring", f); return () => window.removeEventListener("qhost:keyring", f); }, []);
  const vaults = useMemo(() => (k?.vaults ?? []).filter((v) => v.chain === ELY.id && !v.spent), [k]);

  useEffect(() => {
    if (!V || vaults.length === 0) return;
    let on = true;
    Promise.all(vaults.map((v) => pub.readContract({ address: V, abi: QVaultAbi, functionName: "balance", args: [v.vaultId as Hex, ZERO] }).catch(() => 0n)))
      .then((r) => { if (on) setBal(Object.fromEntries(vaults.map((v, i) => [v.vaultId, r[i]]))); });
    return () => { on = false; };
  }, [V, vaults, tick]);

  const connect = useCallback(async () => {
    const p = eth(); if (!p) { setMsg({ text: "No wallet found in this browser. Open the page inside your wallet's browser." }); return; }
    try { const a = (await p.request({ method: "eth_requestAccounts" })) as Hex[]; await onElysium(p); setAcct(a[0]); setMsg(null); } catch (e) { setMsg({ text: short(e) }); }
  }, []);

  if (!V) return <div className="panel" style={{ padding: 24, color: "var(--ink2)" }}>The vault contract is not deployed on Elysium yet. This box turns on the moment it is.</div>;

  const wallet = () => createWalletClient({ chain, transport: custom(eth()!), account: acct as Hex });

  async function deposit(v: VaultRec) {
    setBusy(v.vaultId); setMsg(null);
    try {
      await onElysium(eth()!);
      const h = await wallet().writeContract({ address: V!, abi: QVaultAbi, functionName: "deposit", args: [v.vaultId as Hex], value: parseEther(amt || "0") });
      await pub.waitForTransactionReceipt({ hash: h });
      setMsg({ text: `${amt} HYPE is behind a hash.`, tx: h }); setTick((x) => x + 1);
    } catch (e) { setMsg({ text: short(e) }); } finally { setBusy(""); }
  }

  async function withdraw(v: VaultRec, amount: bigint) {
    if (!k) return; setBusy(v.vaultId); setMsg(null);
    try {
      await onElysium(eth()!);
      // the key signs once: whatever is left rolls to a fresh key named in the signed message
      const next = newVault(k, `rolled from #${v.index}`, ELY.id);
      const digest = await pub.readContract({ address: V!, abi: QVaultAbi, functionName: "withdrawDigest", args: [v.vaultId as Hex, ZERO, acct as Hex, amount, next.vaultId as Hex] });
      const sig = signWithdraw(k, v.index, digest) as unknown as Sig;
      const h = await wallet().writeContract({ address: V!, abi: QVaultAbi, functionName: "withdraw", args: [v.vaultId as Hex, ZERO, acct as Hex, amount, next.vaultId as Hex, sig], gas: 900_000n });
      await pub.waitForTransactionReceipt({ hash: h });
      markSpent(k, v.index, next.index);
      setMsg({ text: `${formatEther(amount)} HYPE out, opened by an 816-byte hash signature. This key is now dead.`, tx: h }); setTick((x) => x + 1);
    } catch (e) { setMsg({ text: short(e) }); } finally { setBusy(""); }
  }

  const backup = () => { const kr = loadKeyring(); if (!kr) return; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([exportBackup(kr)], { type: "application/json" })); a.download = "qhost-vault-backup.json"; a.click(); };

  return (
    <div className="panel" style={{ padding: 24, display: "grid", gap: 14 }}>
      {!acct ? (
        <div><button className="btn pri" onClick={connect}>Connect wallet on Elysium</button></div>
      ) : (
        <div className="mono" style={{ fontSize: 12, color: "var(--mute)" }}>connected {acct.slice(0, 8)}…{acct.slice(-4)} · this wallet only pays gas. it cannot open a vault.</div>
      )}
      {vaults.map((v) => {
        const b = bal[v.vaultId];
        return (
          <div className="panel2" key={v.vaultId} style={{ padding: 18 }}>
            <div className="mono" style={{ fontSize: 11.5, color: "var(--mute)", overflowWrap: "anywhere" }}>vault id {v.vaultId}</div>
            <div className="mono" style={{ fontSize: 22, marginTop: 10 }}>{b === undefined ? "…" : Number(formatEther(b)).toFixed(4)} HYPE</div>
            <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap", alignItems: "center" }}>
              <input className="input mono" style={{ width: 110, height: 38 }} value={amt} onChange={(e) => setAmt(e.target.value)} aria-label="amount in HYPE" />
              <button className="btn sm pri" disabled={!acct || busy === v.vaultId} onClick={() => deposit(v)}>Deposit HYPE</button>
              {b !== undefined && b > 0n && <button className="btn sm" disabled={!acct || busy === v.vaultId} onClick={() => withdraw(v, b)}>Withdraw all</button>}
              {busy === v.vaultId && <span className="mono" style={{ fontSize: 12, color: "var(--mute)" }}>waiting for the chain…</span>}
            </div>
          </div>
        );
      })}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn sm" onClick={() => { newVault(ensureKeyring(), "elysium vault", ELY.id); }}>Open a vault</button>
        {vaults.length > 0 && <button className="btn sm" onClick={backup}>Download backup</button>}
      </div>
      {msg && <div className="mono" style={{ fontSize: 12.5, color: "var(--ice)" }}>{msg.text} {msg.tx && <a href={elyTx(msg.tx)} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>tx ↗</a>}</div>}
      <p className="mono" style={{ fontSize: 11, color: "var(--mute)", margin: 0 }}>the vault key is made in this browser and stays in it. download the backup before you deposit: lose it and the HYPE cannot be recovered by anyone.</p>
    </div>
  );
}
