"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { decodeEventLog, parseEther, parseUnits, type Hex } from "viem";
import { useAccount, useBalance, useReadContract, useWriteContract, usePublicClient } from "wagmi";
import { ConnectButton } from "@/components/app/ConnectButton";
import { TokenImage } from "@/components/app/TokenImage";
import { KaratLaunchpadAbi, KaratRouterAbi, KaratTokenAbi } from "@/lib/abi";
import { hopsToAsset } from "@/lib/route";
import { KARAT, UNCONFIGURED, CHAIN, explorerTx } from "@/lib/chain";
import { ORDERED, depthWarning, ETH_USD } from "@/lib/pairAssets";
import { Q, Q_READY } from "@/lib/qchain";
import { QIdentityAbi, QLauncherAbi } from "@/lib/qabi";
import { ensureKeyring, newVault, identityDraft, adoptDraft, hasKeyring, exportBackup } from "@/lib/keyring";
import { COPY } from "@/lib/content";
import { Scramble } from "@/components/q/Scramble";
import { Hold } from "@/components/q/Hold";
import { ScoreRing } from "@/components/q/SafestCoins";
import { QMark } from "@/components/q/Nav";

type Step = "idle" | "swap" | "approve" | "create" | "identity" | "done" | "error";
const PRESETS = [5, 10, 25, 40];
const DEFAULT_ASSET = ORDERED.find((a) => a.symbol === "SPY") ?? ORDERED[0];
const STEP_LABEL: Record<string, string> = { swap: "swapping ETH into the stock…", approve: "approving the opening buy…", create: "launching your coin…", identity: "writing the identity root…" };

export default function LaunchPage() {
  const { address, isConnected } = useAccount();
  const client = usePublicClient();
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [desc, setDesc] = useState("");
  const [more, setMore] = useState(false);
  const [site, setSite] = useState("");
  const [xUrl, setXUrl] = useState("");
  const [logoURI, setLogoURI] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [assetAddr, setAssetAddr] = useState(DEFAULT_ASSET?.address ?? "");
  const [buyUsd, setBuyUsd] = useState(10);
  const [step, setStep] = useState<Step>("idle");
  const [err, setErr] = useState("");
  const [result, setResult] = useState<{ token: Hex; tx: Hex; vaultId: Hex; root: Hex; idTx?: Hex } | null>(null);
  const nonce = useMemo(() => Math.random().toString(36).slice(2), []);

  const asset = useMemo(() => ORDERED.find((a) => a.address === assetAddr), [assetAddr]);
  const warning = asset && asset.address !== DEFAULT_ASSET?.address ? depthWarning(asset) : null;
  const pad = KARAT.launchpad as `0x${string}`;
  const oneTx = !!Q.launcher;

  // opening buy: mandatory on the launchpad, capped at 1 % of supply (about $55). always paid from ETH here.
  const ethIn = parseEther(((buyUsd * (oneTx ? 1 : 1.12)) / ETH_USD).toFixed(8));
  const target = asset && asset.priceUsd > 0 ? parseUnits((buyUsd / asset.priceUsd).toFixed(8), asset.decimals) : 0n;
  const ethBal = useBalance({ address, query: { enabled: !!address, refetchInterval: 12_000 } });
  const hasEth = (ethBal.data?.value ?? 0n) >= ethIn + parseEther("0.0002");
  const { writeContractAsync } = useWriteContract();

  async function onPick(file?: File) {
    if (!file) return; setUploadError("");
    if (!file.type.startsWith("image/")) { setUploadError("Use a PNG, JPG, GIF or WebP picture."); return; }
    setUploading(true);
    try {
      const img = await squarePng(file, 512);
      const body = new FormData(); body.append("file", img, `logo.${img.type.split("/")[1] ?? "png"}`);
      const r = await fetch("/api/upload", { method: "POST", body }); const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.url) throw new Error(j.error || "Upload failed. You can launch without a picture.");
      setLogoURI(j.url);
    } catch (e) { setUploadError(e instanceof Error ? e.message : "Upload failed. You can launch without a picture."); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  const filled = name.trim().length > 0 && symbol.trim().length > 0;
  const ready = isConnected && !UNCONFIGURED && filled && !!asset && hasEth && !uploading;
  const busy = step !== "idle" && step !== "error";

  async function launch() {
    if (!ready || !client || !address || !asset) return;
    setErr("");
    try {
      const k = ensureKeyring();
      const root = identityDraft(k, nonce).tree.root as Hex;
      const vault = newVault(k, `${symbol.toUpperCase()} dev vault`);
      const meta = desc || site || xUrl ? `${logoURI || "https://qhost.world/i/none"}#${encodeURIComponent(JSON.stringify({ d: desc, s: site, x: xUrl }))}` : logoURI;
      const path = hopsToAsset(assetAddr);
      if (!path.length) throw new Error(`No ETH route to ${asset.symbol}. Pick another stock.`);
      let tx: Hex; let token: Hex | null = null; let idTx: Hex | undefined;

      if (Q.launcher) {
        // one signature: swap, open the pool, receive the coins
        setStep("create");
        tx = await writeContractAsync({ chainId: CHAIN.id, address: Q.launcher, abi: QLauncherAbi, functionName: "launch", value: ethIn,
          args: [{ name: name.trim(), symbol: symbol.trim().toUpperCase(), logoURI: meta, pairAsset: assetAddr as Hex, feePips: 20_000, minAsset: (target * 70n) / 100n }, path as never] });
        const rc = await client.waitForTransactionReceipt({ hash: tx });
        if (rc.status !== "success") throw new Error("The launch transaction reverted. Nothing was spent except gas.");
        for (const log of rc.logs) { try { const ev = decodeEventLog({ abi: QLauncherAbi, data: log.data, topics: log.topics }); if (ev.eventName === "Launched") { token = (ev.args as { token: Hex }).token; break; } } catch { /* other log */ } }
      } else {
        setStep("swap");
        const sh = await writeContractAsync({ chainId: CHAIN.id, address: KARAT.router as Hex, abi: KaratRouterAbi, functionName: "swapExactInput", args: [path as never, ethIn, 0n, address], value: ethIn });
        await client.waitForTransactionReceipt({ hash: sh });
        const got = await client.readContract({ address: assetAddr as Hex, abi: KaratTokenAbi, functionName: "balanceOf", args: [address] });
        if (got === 0n) throw new Error("The ETH swap returned nothing. Try another stock.");
        const buyRaw = got < target ? got : target;
        const allowed = await client.readContract({ address: assetAddr as Hex, abi: KaratTokenAbi, functionName: "allowance", args: [address, pad] });
        if (allowed < buyRaw) { setStep("approve"); const h = await writeContractAsync({ chainId: CHAIN.id, address: assetAddr as Hex, abi: KaratTokenAbi, functionName: "approve", args: [pad, buyRaw] }); await client.waitForTransactionReceipt({ hash: h }); }
        setStep("create");
        tx = await writeContractAsync({ chainId: CHAIN.id, address: pad, abi: KaratLaunchpadAbi, functionName: "create", args: [name.trim(), symbol.trim().toUpperCase(), meta, assetAddr as Hex, 20_000, 100_000, buyRaw] });
        const rc = await client.waitForTransactionReceipt({ hash: tx });
        for (const log of rc.logs) { try { const ev = decodeEventLog({ abi: KaratLaunchpadAbi, data: log.data, topics: log.topics }); if (ev.eventName === "Launched") { token = (ev.args as { token: Hex }).token; break; } } catch { /* other log */ } }
        if (token && Q_READY && Q.identity) { setStep("identity"); idTx = await writeContractAsync({ chainId: CHAIN.id, address: Q.identity, abi: QIdentityAbi, functionName: "register", args: [token, root] }); await client.waitForTransactionReceipt({ hash: idTx }); }
      }
      if (!token) throw new Error("Launched, but the coin address was not found in the receipt. Check your wallet history.");
      adoptDraft(k, nonce, token);
      await fetch("/api/coin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, vaultId: vault.vaultId, root, pairAsset: assetAddr, creator: address, symbol }) }).catch(() => {});
      setResult({ token, tx, vaultId: vault.vaultId as Hex, root, idTx });
      setStep("done");
    } catch (e) {
      setStep("error");
      const m = e instanceof Error ? e.message : "";
      setErr(/user rejected|denied/i.test(m) ? "You cancelled the signature. Nothing was sent." : /insufficient funds/i.test(m) ? "Not enough ETH in this wallet for the opening buy and gas." : /FirstBuyTooLarge/i.test(m) ? "That opening buy is above the 1 % cap. Pick a smaller one." : (m.split("\n")[0].slice(0, 200) || "Something went wrong. Nothing was spent except gas."));
    }
  }

  const label = !filled ? "Name and ticker first" : uploading ? "uploading your picture…" : !hasEth ? `You need about $${buyUsd + 1} of ETH on Robinhood Chain` : busy ? STEP_LABEL[step] ?? "working…" : "Hold to launch";

  return (
    <div className="wrap" style={{ padding: "48px 0 80px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) minmax(0, .8fr)", gap: 40, alignItems: "start" }}>
        <div>
          <Scramble as="h1" className="h-l" text="launch a coin." />
          <p className="lede" style={{ marginTop: 16 }}>Name, ticker, hold. {oneTx ? "One signature." : "Three signatures."} You pay in ETH, your coin goes live on Robinhood Chain paired against a tokenized stock.</p>

          <div className="panel2" style={{ padding: "12px 16px", marginTop: 18, fontSize: 13.5, color: "var(--ink2)" }}>
            <b style={{ color: "var(--ink)" }}>The launchpad runs on Robinhood Chain.</b> That is where tokenized stocks live, and every coin here is paired against one. You launch with ETH. $QHOST itself trades on Solana.
          </div>
          {step === "done" && result ? (
            <div className="panel seal" style={{ padding: 28, marginTop: 28 }}>
              <div className="chip ice">live</div>
              <h2 className="h-m" style={{ marginTop: 14 }}>${symbol.toUpperCase()} is live.</h2>
              <p style={{ color: "var(--ink2)", marginTop: 10 }}>Your coin is trading on Robinhood Chain against {asset?.symbol}. Your opening buy is in your wallet.</p>
              <div className="mono" style={{ fontSize: 12, color: "var(--mute)", marginTop: 16, display: "grid", gap: 6, overflowWrap: "anywhere" }}>
                <div>CA <a href={`/t/${result.token}`} style={{ color: "var(--ink)" }}>{result.token}</a></div>
                <div>tx <a href={explorerTx(result.tx)} target="_blank" rel="noreferrer" style={{ color: "var(--ink2)" }}>{result.tx.slice(0, 22)}… ↗</a></div>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 18, flexWrap: "wrap" }}>
                <Link className="btn pri" href={`/t/${result.token}`}>Open ${symbol.toUpperCase()} →</Link>
                <a className="btn" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(`$${symbol.toUpperCase()} is live on qHOST, the first quantum-resistant launchpad on Robinhood Chain.\n\nCA: ${result.token}\n\nhttps://qhost.world/t/${result.token}`)}`}>Post on X</a>
                <button className="btn" onClick={() => download(`qhost-backup-${symbol.toLowerCase()}.json`, exportBackup(ensureKeyring()))}>Vault backup</button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => e.preventDefault()} style={{ display: "grid", gap: 18, marginTop: 28 }}>
              <div style={{ display: "grid", gridTemplateColumns: "76px 1fr 1fr", gap: 12, alignItems: "end" }}>
                <button type="button" onClick={() => fileRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onPick(e.dataTransfer.files?.[0]); }} aria-label="Add a picture"
                  style={{ width: 76, height: 76, borderRadius: 14, background: "#0b0c0d", border: "1px dashed var(--line2)", display: "grid", placeItems: "center", overflow: "hidden", color: "var(--mute)", fontSize: 11 }}>
                  {logoURI ? <TokenImage uri={logoURI} symbol={symbol || "?"} size={76} /> : <span className="mono">{uploading ? "…" : "+ pic"}</span>}
                </button>
                <label className="field"><span>Name</span><input className="input" placeholder="Q Day" value={name} maxLength={32} onChange={(e) => setName(e.target.value)} /></label>
                <label className="field"><span>Ticker</span><div style={{ position: "relative" }}><span className="mono" style={{ position: "absolute", left: 14, top: 13, color: "var(--mute)" }}>$</span><input className="input mono" style={{ paddingLeft: 28 }} placeholder="QDAY" maxLength={10} value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} /></div></label>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onPick(e.target.files?.[0])} />
              </div>
              {uploadError && <div style={{ fontSize: 12.5, color: "var(--a)" }}>{uploadError}</div>}

              <div className="field">
                <span>Your first buy, paid in ETH</span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {PRESETS.map((v) => <button type="button" key={v} className={`chip ${buyUsd === v ? "ice" : ""}`} style={{ height: 36, padding: "0 16px", fontSize: 13.5 }} onClick={() => setBuyUsd(v)}>${v}</button>)}
                </div>
              </div>

              <button type="button" className="mono" style={{ textAlign: "left", fontSize: 12.5, color: "var(--mute)" }} onClick={() => setMore((v) => !v)}>{more ? "−" : "+"} description, links, paired stock ({asset?.symbol})</button>
              {more && (
                <div style={{ display: "grid", gap: 14 }}>
                  <textarea className="input" placeholder="One or two lines people will see on the coin page" value={desc} maxLength={200} onChange={(e) => setDesc(e.target.value)} />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <input className="input" placeholder="https:// website" value={site} maxLength={80} onChange={(e) => setSite(e.target.value)} />
                    <input className="input" placeholder="https://x.com/" value={xUrl} maxLength={80} onChange={(e) => setXUrl(e.target.value)} />
                  </div>
                  <div className="field"><span>Paired against</span>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {ORDERED.filter((a) => !a.thin).slice(0, 12).map((a) => <button type="button" key={a.address} className={`chip ${a.address === assetAddr ? "ice" : ""}`} style={{ height: 32, padding: "0 12px", fontSize: 12.5 }} onClick={() => setAssetAddr(a.address)}>{a.symbol}</button>)}
                    </div>
                    {warning && <div className="mono" style={{ fontSize: 11.5, color: "var(--a)" }}>{warning}</div>}
                  </div>
                </div>
              )}

              <div style={{ marginTop: 4 }}>
                {!isConnected ? <ConnectButton full /> : <Hold label={label} holdLabel="keep holding…" disabled={!ready || busy} onDone={launch} />}
                <div className="mono" style={{ fontSize: 11.5, color: "var(--mute)", marginTop: 10 }}>
                  {isConnected ? `${oneTx ? "one signature" : "three signatures"} · about $${buyUsd} of ETH buys your first ${asset?.symbol}-paired bag · 2 % pool fee: 55 % to holders, 45 % to the dev and the protocol` : "connect a wallet on Robinhood Chain to launch"}
                </div>
                {err && <div style={{ color: "var(--r)", fontSize: 13, marginTop: 10 }}>{err}</div>}
                {UNCONFIGURED && <div style={{ color: "var(--a)", fontSize: 13, marginTop: 10 }}>No launchpad deployment configured.</div>}
              </div>
            </form>
          )}
        </div>

        <aside style={{ display: "grid", gap: 16, position: "sticky", top: 76 }}>
          <div className="panel" style={{ padding: 22 }}>
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, overflow: "hidden", background: "#0b0c0d", border: "1px solid var(--line2)", display: "grid", placeItems: "center" }}>{logoURI ? <TokenImage uri={logoURI} symbol={symbol || "?"} size={48} /> : <QMark size={22} />}</div>
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 500 }}>{name || "Your coin"}</div><div className="mono" style={{ fontSize: 12, color: "var(--mute)" }}>${symbol || "TICKER"} · vs {asset?.symbol ?? "—"}</div></div>
              <ScoreRing n={35} />
            </div>
            <p style={{ fontSize: 13, color: "var(--ink2)", margin: "14px 0 0" }}>{COPY.launch.scoreNote}</p>
          </div>
          <div className="panel" style={{ padding: 22 }}>
            <div className="label" style={{ marginBottom: 14 }}>ships with your coin</div>
            <div style={{ display: "grid", gap: 14 }}>
              {COPY.launch.ships.map((s, i) => (
                <div key={s.t} style={{ display: "grid", gridTemplateColumns: "28px 1fr", gap: 12 }}>
                  <span className="ico" style={{ width: 28, height: 28, fontSize: 10 }}>{["◎", "▣", "⌘"][i]}</span>
                  <div><div style={{ fontSize: 14, fontWeight: 500 }}>{s.t}</div><div style={{ fontSize: 12.5, color: "var(--mute)" }}>{s.p}</div></div>
                </div>
              ))}
            </div>
            <div className="onchain" style={{ marginTop: 16 }}>on Robinhood Chain</div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function download(name: string, text: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "application/json" })); a.download = name; a.click();
}

async function squarePng(file: File, size: number): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(size, side);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot process images.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const enc = (type: string, q?: number) => new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), type, q));
  // smallest first: webp where the browser can encode it, then png, then jpeg as a last resort
  for (const [type, q] of [["image/webp", 0.9], ["image/png", undefined], ["image/jpeg", 0.88]] as const) {
    const b = await enc(type, q);
    if (b && b.type === type && b.size <= 950_000) return b;
  }
  throw new Error("Could not encode the image.");
}
