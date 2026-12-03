"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { formatEther, formatUnits, parseEther, parseUnits, type Hex } from "viem";
import { useAccount, usePublicClient, useWriteContract, useBalance } from "wagmi";
import { ConnectButton } from "@/components/app/ConnectButton";
import { COPY } from "@/lib/content";
import { Scramble } from "@/components/q/Scramble";
import { QubitChip } from "@/components/q/QubitChip";
import { CanaryBird } from "@/components/q/CanaryBird";
import { Hold } from "@/components/q/Hold";
import { Q, Q_READY } from "@/lib/qchain";
import { QVaultAbi, QBunkerAbi } from "@/lib/qabi";
import { KaratTokenAbi } from "@/lib/abi";
import { PAIR_ASSETS } from "@/lib/pairAssets";
import { CHAIN, explorerTx } from "@/lib/chain";
import { useCanary } from "@/lib/useCanary";
import { ensureKeyring, loadKeyring, newVault, signWithdraw, markSpent, exportBackup, importBackup, type Keyring, type VaultRec } from "@/lib/keyring";

const ZERO = "0x0000000000000000000000000000000000000000" as const;
const TABS = ["vaults", "auto", "canary", "how"] as const;

function useKeyring() {
  const [k, setK] = useState<Keyring | null>(null);
  useEffect(() => { setK(loadKeyring()); const f = () => setK(loadKeyring()); window.addEventListener("qhost:keyring", f); return () => window.removeEventListener("qhost:keyring", f); }, []);
  return k;
}

export default function BunkerPage() {
  return <Suspense><Bunker /></Suspense>;
}

function Bunker() {
  const sp = useSearchParams();
  const initial = Math.max(0, TABS.indexOf((sp.get("tab") ?? "vaults") as typeof TABS[number]));
  const [tab, setTab] = useState(initial);
  const { isConnected } = useAccount();
  return (
    <div className="wrap" style={{ padding: "48px 0 80px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.2fr) minmax(0,.8fr)", gap: 40, alignItems: "center" }}>
        <div>
          <Scramble as="h1" className="h-l" text="the bunker." />
          <p className="lede" style={{ marginTop: 16 }}>{COPY.bunker.lede}</p>
          {!isConnected && <div style={{ marginTop: 20, maxWidth: 220 }}><ConnectButton full /></div>}
          <div className="mono" style={{ fontSize: 12, color: "var(--mute)", marginTop: 12 }}>this page talks to Robinhood Chain: ETH and tokenized stocks. for HYPE, <a href="/elysium#vault" style={{ textDecoration: "underline" }}>use the Elysium vault</a>.</div>
          <div className="chip amber" style={{ marginTop: 12, height: "auto", padding: "6px 10px", whiteSpace: "normal", lineHeight: 1.4 }}>the Robinhood Chain canary was never funded: its baseline is 0, so the automatic trigger cannot fire here. vaults and bunker mode work. the funded canary is on Elysium.</div>
          {!Q_READY && <div className="chip amber" style={{ marginTop: 16 }}>vaults switch on once the vault contract is deployed</div>}
        </div>
        <div style={{ maxWidth: 300, justifySelf: "end" }}><QubitChip state="vault" size={300} /></div>
      </div>
      <div className="tabs" style={{ marginTop: 40 }}>{COPY.bunker.tabs.map((t, i) => <button key={t} className={`tab ${i === tab ? "on" : ""}`} onClick={() => setTab(i)}>{t}</button>)}</div>
      <div style={{ marginTop: 28 }}>
        {tab === 0 && <Vaults />}
        {tab === 1 && <AutoBunker />}
        {tab === 2 && <CanaryTab />}
        {tab === 3 && <HowItOpens />}
      </div>
    </div>
  );
}

/* ---------------- vaults ---------------- */
function Vaults() {
  const { address, isConnected } = useAccount();
  const k = useKeyring();
  const client = usePublicClient();
  const { writeContractAsync } = useWriteContract();
  const [bal, setBal] = useState<Record<string, { eth: bigint; tokens: Record<string, bigint> }>>({});
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [amt, setAmt] = useState("0.01");
  const [tokenSel, setTokenSel] = useState<string>(ZERO);
  const [importText, setImportText] = useState("");

  const vaults = useMemo(() => (k?.vaults ?? []).filter((v) => !v.spent && !v.chain), [k]);

  useEffect(() => {
    if (!client || !Q.vault || vaults.length === 0) return;
    let on = true;
    (async () => {
      const out: typeof bal = {};
      for (const v of vaults) {
        const eth = await client.readContract({ address: Q.vault!, abi: QVaultAbi, functionName: "balance", args: [v.vaultId as Hex, ZERO] }).catch(() => 0n);
        const tokens: Record<string, bigint> = {};
        await Promise.all(PAIR_ASSETS.slice(0, 12).map(async (a) => {
          const b = await client.readContract({ address: Q.vault!, abi: QVaultAbi, functionName: "balance", args: [v.vaultId as Hex, a.address as Hex] }).catch(() => 0n);
          if (b > 0n) tokens[a.address] = b;
        }));
        out[v.vaultId] = { eth, tokens };
      }
      if (on) setBal(out);
    })();
    return () => { on = false; };
  }, [client, vaults, busy]);

  if (!isConnected) return <div className="panel" style={{ padding: 26 }}><p style={{ color: "var(--ink2)", margin: 0 }}>Connect a wallet to see your vaults.</p><div style={{ marginTop: 14, maxWidth: 200 }}><ConnectButton full /></div></div>;

  async function deposit(v: VaultRec) {
    if (!client || !Q.vault) return; setMsg(""); setBusy(v.vaultId);
    try {
      let h: Hex;
      if (tokenSel === ZERO) h = await writeContractAsync({ address: Q.vault, abi: QVaultAbi, functionName: "deposit", args: [v.vaultId as Hex], value: parseEther(amt || "0") });
      else {
        const a = PAIR_ASSETS.find((x) => x.address === tokenSel)!; const raw = parseUnits(amt || "0", a.decimals);
        const allowance = await client.readContract({ address: tokenSel as Hex, abi: KaratTokenAbi, functionName: "allowance", args: [address!, Q.vault] });
        if (allowance < raw) { const ah = await writeContractAsync({ address: tokenSel as Hex, abi: KaratTokenAbi, functionName: "approve", args: [Q.vault, raw] }); await client.waitForTransactionReceipt({ hash: ah }); }
        h = await writeContractAsync({ address: Q.vault, abi: QVaultAbi, functionName: "depositToken", args: [v.vaultId as Hex, tokenSel as Hex, raw] });
      }
      await client.waitForTransactionReceipt({ hash: h });
      setMsg(`sealed. tx ${h.slice(0, 10)}…`);
      fetch("/api/log", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "VAULT", text: `${amt} ${tokenSel === ZERO ? "ETH" : PAIR_ASSETS.find((x) => x.address === tokenSel)?.symbol} moved behind a hash` }) }).catch(() => {});
    } catch (e) { setMsg(e instanceof Error ? e.message.split("\n")[0].slice(0, 200) : "failed"); } finally { setBusy(""); }
  }

  async function withdraw(v: VaultRec, token: Hex, amount: bigint) {
    if (!client || !Q.vault || !k || !address) return; setMsg(""); setBusy(v.vaultId);
    try {
      const next = newVault(k, `rolled from #${v.index}`);
      const digest = await client.readContract({ address: Q.vault, abi: QVaultAbi, functionName: "withdrawDigest", args: [v.vaultId as Hex, token, address, amount, next.vaultId as Hex] });
      const sig = signWithdraw(k, v.index, digest) as unknown as readonly [Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex, Hex];
      const h = await writeContractAsync({ address: Q.vault, abi: QVaultAbi, functionName: "withdraw", args: [v.vaultId as Hex, token, address, amount, next.vaultId as Hex, sig] });
      await client.waitForTransactionReceipt({ hash: h });
      markSpent(k, v.index, next.index);
      setMsg(`${token === ZERO ? formatEther(amount) + " ETH" : "tokens"} out. the rest moved to a fresh key. tx ${h.slice(0, 10)}…`);
    } catch (e) { setMsg(e instanceof Error ? e.message.split("\n")[0].slice(0, 200) : "failed"); } finally { setBusy(""); }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.3fr) minmax(0,.7fr)", gap: 24, alignItems: "start" }}>
      <div style={{ display: "grid", gap: 12 }}>
        {vaults.length === 0 && <div className="panel" style={{ padding: 26, color: "var(--ink2)" }}>No vault yet. Open one: a fresh Winternitz key is made in this browser, and its hash becomes the vault. Nothing goes on chain until you deposit.</div>}
        {vaults.map((v) => {
          const b = bal[v.vaultId];
          return (
            <div className="panel" key={v.vaultId} style={{ padding: 22 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <div><div style={{ fontWeight: 500 }}>{v.label ?? `vault #${v.index}`}</div><div className="mono" style={{ fontSize: 11.5, color: "var(--mute)" }}>{v.vaultId.slice(0, 22)}…{v.vaultId.slice(-6)}</div></div>
                <span className="chip ice">▣ hash-locked</span>
              </div>
              <div className="mono" style={{ fontSize: 22, marginTop: 14 }}>{b ? Number(formatEther(b.eth)).toFixed(4) : "…"} ETH</div>
              {b && Object.entries(b.tokens).map(([a, n]) => { const pa = PAIR_ASSETS.find((x) => x.address === a)!; return <div key={a} className="mono" style={{ fontSize: 13, color: "var(--ink2)" }}>{Number(formatUnits(n, pa.decimals)).toFixed(4)} {pa.symbol}</div>; })}
              <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap", alignItems: "center" }}>
                <select className="input" style={{ width: 120, height: 38 }} value={tokenSel} onChange={(e) => setTokenSel(e.target.value)}><option value={ZERO}>ETH</option>{PAIR_ASSETS.slice(0, 12).map((a) => <option key={a.address} value={a.address}>{a.symbol}</option>)}</select>
                <input className="input mono" style={{ width: 120, height: 38 }} value={amt} onChange={(e) => setAmt(e.target.value)} />
                <button className="btn sm pri" disabled={!Q_READY || busy === v.vaultId} onClick={() => deposit(v)}>Seal in</button>
                {b && b.eth > 0n && <button className="btn sm" disabled={busy === v.vaultId} onClick={() => withdraw(v, ZERO, b.eth)}>Withdraw all ETH</button>}
                {b && Object.entries(b.tokens).map(([a, n]) => <button key={a} className="btn sm" disabled={busy === v.vaultId} onClick={() => withdraw(v, a as Hex, n)}>Withdraw {PAIR_ASSETS.find((x) => x.address === a)?.symbol}</button>)}
              </div>
              <div className="mono" style={{ fontSize: 11, color: "var(--mute)", marginTop: 10 }}>one key, one signature: a withdrawal pays you and rolls what&apos;s left to a fresh vault automatically.</div>
            </div>
          );
        })}
        {msg && <div className="mono" style={{ fontSize: 12.5, color: "var(--ice)" }}>{msg}</div>}
        <div><button className="btn" onClick={() => newVault(ensureKeyring())}>Open a new vault</button></div>
      </div>
      <div className="panel" style={{ padding: 22 }}>
        <div className="label">backup</div>
        <p style={{ fontSize: 13, color: "var(--ink2)", margin: "10px 0 0" }}>Your vault keys live only in this browser. Lose them and the ETH in those vaults is gone. There is no reset.</p>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button className="btn sm" disabled={!k} onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([exportBackup(k!)], { type: "application/json" })); a.download = "qhost-vault-backup.json"; a.click(); }}>Download backup</button>
        </div>
        <textarea className="input mono" style={{ marginTop: 14, fontSize: 11.5, minHeight: 70 }} placeholder="paste a backup to restore" value={importText} onChange={(e) => setImportText(e.target.value)} />
        <button className="btn sm" style={{ marginTop: 8 }} disabled={!importText} onClick={() => { try { importBackup(importText); setImportText(""); setMsg("backup restored."); } catch (e) { setMsg(e instanceof Error ? e.message : "bad backup"); } }}>Restore</button>
        <p className="mono" style={{ fontSize: 11, color: "var(--mute)", marginTop: 12 }}>restoring an old backup restores an old view of which keys were used. check the chain before withdrawing.</p>
      </div>
    </div>
  );
}

/* ---------------- auto-bunker ---------------- */
function AutoBunker() {
  const { address, isConnected } = useAccount();
  const k = useKeyring();
  const client = usePublicClient();
  const { writeContractAsync } = useWriteContract();
  const [sel, setSel] = useState<string[]>([]);
  const [esc, setEsc] = useState<{ vaultId: Hex; tokens: readonly Hex[]; at: bigint } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [mode, setMode] = useState<"auto" | "now">("auto");
  const eth = useBalance({ address });

  useEffect(() => {
    if (!client || !Q.bunker || !address) return;
    client.readContract({ address: Q.bunker, abi: QBunkerAbi, functionName: "escapeOf", args: [address] }).then(([vaultId, tokens, at]) => setEsc(at > 0n ? { vaultId, tokens, at } : null)).catch(() => {});
  }, [client, address, busy]);

  if (!isConnected) return <div className="panel" style={{ padding: 26 }}><p style={{ color: "var(--ink2)", margin: 0 }}>Connect a wallet to keep going.</p><div style={{ marginTop: 14, maxWidth: 200 }}><ConnectButton full /></div></div>;

  async function arm() {
    if (!client || !Q.bunker || !address) return; setBusy(true); setMsg("");
    try {
      const kr = ensureKeyring();
      const v = kr.vaults.find((x) => !x.spent && !x.chain) ?? newVault(kr, "escape vault");
      for (const t of sel) {
        const a = await client.readContract({ address: t as Hex, abi: KaratTokenAbi, functionName: "allowance", args: [address, Q.bunker] });
        if (a < 2n ** 255n) { const h = await writeContractAsync({ address: t as Hex, abi: KaratTokenAbi, functionName: "approve", args: [Q.bunker, 2n ** 256n - 1n] }); await client.waitForTransactionReceipt({ hash: h }); }
      }
      const fn = mode === "auto" ? "arm" : "bunkerNow";
      const h = await writeContractAsync({ address: Q.bunker, abi: QBunkerAbi, functionName: fn, args: [v.vaultId as Hex, sel as Hex[]] });
      await client.waitForTransactionReceipt({ hash: h });
      if (mode === "now" && eth.data && eth.data.value > parseEther("0.002") && Q.vault) {
        const h2 = await writeContractAsync({ address: Q.vault, abi: QVaultAbi, functionName: "deposit", args: [v.vaultId as Hex], value: eth.data.value - parseEther("0.002") });
        await client.waitForTransactionReceipt({ hash: h2 });
      }
      setMsg(mode === "auto" ? `armed. your escape waits, approved and unsent. tx ${h.slice(0, 10)}…` : `sealed. everything moved behind a hash. tx ${h.slice(0, 10)}…`);
      fetch("/api/log", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "VAULT", text: mode === "auto" ? "an escape was armed against the canary" : "a wallet went into bunker mode" }) }).catch(() => {});
    } catch (e) { setMsg(e instanceof Error ? e.message.split("\n")[0].slice(0, 200) : "failed"); } finally { setBusy(false); }
  }
  async function disarm() {
    if (!client || !Q.bunker) return; setBusy(true);
    try { const h = await writeContractAsync({ address: Q.bunker, abi: QBunkerAbi, functionName: "disarm" }); await client.waitForTransactionReceipt({ hash: h }); setMsg("Disarmed. That escape can never land now."); } catch (e) { setMsg(e instanceof Error ? e.message.split("\n")[0].slice(0, 200) : "failed"); } finally { setBusy(false); }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.3fr) minmax(0,.7fr)", gap: 24, alignItems: "start" }}>
      <div className="panel" style={{ padding: 24 }}>
        <div style={{ display: "flex", gap: 6 }}>
          <button className={`chip ${mode === "auto" ? "ice" : ""}`} style={{ height: 32, padding: "0 12px" }} onClick={() => setMode("auto")}>Auto-bunker</button>
          <button className={`chip ${mode === "now" ? "ice" : ""}`} style={{ height: 32, padding: "0 12px" }} onClick={() => setMode("now")}>Bunker mode</button>
        </div>
        <h2 className="h-m" style={{ marginTop: 16 }}>{mode === "auto" ? "Sign your escape now, while your key is still safe." : "One hold, everything sealed."}</h2>
        <p style={{ color: "var(--ink2)", fontSize: 14.5, marginTop: 10 }}>
          {mode === "auto" ? "You approve the bunker for the stocks you want saved. The approval waits, unsent, on chain. The moment the canary's ETH moves, anyone can pull the trigger and your stocks go into your hash-locked vault. Nobody, including us, can move them anywhere else." : "Everything in your wallet, your stocks and your ETH except a little for fees, moves into a fresh Winternitz vault now. The site locks down around you. Your vault stays sealed until you sign a withdrawal."}
        </p>
        <div className="label" style={{ marginTop: 18 }}>what to {mode === "auto" ? "evacuate" : "seal"}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          {PAIR_ASSETS.slice(0, 14).map((a) => <button key={a.address} className={`chip ${sel.includes(a.address) ? "ice" : ""}`} style={{ height: 32, padding: "0 12px" }} onClick={() => setSel((s) => s.includes(a.address) ? s.filter((x) => x !== a.address) : [...s, a.address])}>{a.symbol}</button>)}
          {mode === "now" && <span className="chip amber" style={{ height: 32 }}>+ all ETH except 0.002</span>}
        </div>
        <div style={{ marginTop: 20 }}>
          {mode === "auto" ? <button className="btn pri" disabled={!Q_READY || !Q.bunker || busy || sel.length === 0} onClick={arm}>{busy ? "working…" : "Arm auto-bunker →"}</button>
            : <Hold label="Hold to seal everything" disabled={!Q_READY || !Q.bunker || busy} onDone={arm} />}
        </div>
        {msg && <div className="mono" style={{ fontSize: 12.5, color: "var(--ice)", marginTop: 12 }}>{msg}</div>}
        {!Q.bunker && <div className="chip amber" style={{ marginTop: 12 }}>auto-bunker switches on once the bunker contract is deployed</div>}
      </div>
      <div className="panel" style={{ padding: 22 }}>
        <div className="label">your escape</div>
        {esc ? (
          <div className="mono" style={{ fontSize: 12.5, marginTop: 10, display: "grid", gap: 6 }}>
            <div><span className="mute">status</span> <span style={{ color: "var(--ice)" }}>armed</span></div>
            <div><span className="mute">since</span> {new Date(Number(esc.at) * 1000).toLocaleString("en-US")}</div>
            <div><span className="mute">to vault</span> {esc.vaultId.slice(0, 14)}…</div>
            <div><span className="mute">tokens</span> {esc.tokens.map((t) => PAIR_ASSETS.find((a) => a.address.toLowerCase() === t.toLowerCase())?.symbol ?? t.slice(0, 8)).join(", ")}</div>
            <button className="btn sm" style={{ marginTop: 8, justifySelf: "start" }} disabled={busy} onClick={disarm}>Disarm</button>
          </div>
        ) : <p style={{ fontSize: 13, color: "var(--mute)", margin: "10px 0 0" }}>Nothing armed from this wallet.</p>}
        <div className="label" style={{ marginTop: 22 }}>how it fires</div>
        <ol style={{ fontSize: 13, color: "var(--ink2)", paddingLeft: 18, margin: "10px 0 0", display: "grid", gap: 6 }}>
          <li>You approve the bunker contract for the stocks you pick, and name your vault.</li>
          <li>The approval sits on chain. Nothing moves.</li>
          <li>The canary&apos;s balance is read by the contract itself. If it ever drops, <span className="mono">fire()</span> unlocks for everyone.</li>
          <li>Anyone can call it. Your stocks go into your vault, nowhere else.</li>
          <li>Disarm any time. That clears the escape on chain.</li>
        </ol>
      </div>
    </div>
  );
}

/* ---------------- canary ---------------- */
function CanaryTab() {
  const c = useCanary();
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 24 }}>
      <div className="panel" style={{ padding: 26 }}>
        <div className="canary"><CanaryBird dead={!c.alive} /><div><h2 className="h-m" style={{ color: c.alive ? undefined : "var(--r)" }}>{Number(c.balance) === 0 ? "This canary holds nothing." : c.alive ? COPY.canary.alive : COPY.canary.dead}</h2><p style={{ color: "var(--ink2)", fontSize: 14, margin: "8px 0 0" }}>The Robinhood Chain canary is an address whose key was thrown away at creation. It was never funded and never signed, so its public key is not on chain and its baseline is 0. It cannot trip. The canary that holds funds, with a published public key, is on Elysium.</p></div></div>
        <div className="mono" style={{ fontSize: 12.5, marginTop: 20, display: "grid", gap: 6 }}>
          <div><span className="mute">address</span> {c.address ? <a href={`${CHAIN.explorer}/address/${c.address}`} target="_blank" rel="noreferrer">{c.address}</a> : "not configured yet"}</div>
          <div><span className="mute">holds</span> {c.balance} ETH</div>
          <div><span className="mute">signatures ever</span> {c.nonce}</div>
          <div><span className="mute">checked</span> {c.ago} · every 30s here, every block in the bunker contract</div>
        </div>
      </div>
      <div className="panel" style={{ padding: 26, fontSize: 14, color: "var(--ink2)" }}>
        <div className="label">how the canary was made</div>
        <p style={{ marginTop: 10 }}>A fresh secp256k1 key was generated in a process that printed only the address and exited. The private key was never written, logged or returned. The address has not been funded.</p>
        <p>A signature from the canary is a serious signal, but the signal alone does not establish how the key was obtained. Treat it as an operational tripwire, not conclusive proof of a quantum breakthrough.</p>
        <p>The bunker contract reads the canary&apos;s balance directly. There is no server between the tripwire and your escape.</p>
      </div>
    </div>
  );
}

/* ---------------- how it opens ---------------- */
function HowItOpens() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
      {[
        ["1 · a key is born", "Your browser makes 34 random 24-byte secrets and hashes each one 255 times. The 34 ends are hashed together: that hash is your vault id. ETH and stocks go to the vault contract under that id. No private key exists for it."],
        ["2 · you sign a withdrawal", "The message says who gets paid, how much, which token, and the next vault. It is hashed to 32 bytes plus a 2-byte checksum. For each byte, your browser hashes the matching secret that many times and reveals the result."],
        ["3 · the contract finishes the chains", "It hashes each revealed point the remaining steps, hashes the 34 ends, and checks it matches your vault id. It pays the recipient and moves everything left to the next vault named in the message."],
        ["4 · the key is spent", "One key, one signature. Revealing a chain at step d lets anyone compute later steps, so the checksum stops forgery: raising any byte lowers the checksum, which would mean walking a chain backwards through keccak-256. Nobody can."],
      ].map(([t, p]) => <div className="card" key={t}><div className="mono" style={{ fontSize: 12, color: "var(--ice)" }}>{t}</div><p style={{ fontSize: 13.5, color: "var(--ink2)", margin: "10px 0 0" }}>{p}</p></div>)}
    </div>
  );
}
