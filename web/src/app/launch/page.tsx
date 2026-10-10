"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { decodeEventLog, parseEther, parseUnits, type Hex } from "viem";
import { useAccount, useBalance, useReadContract, useWriteContract, usePublicClient } from "wagmi";
import { ConnectButton } from "@/components/app/ConnectButton";
import { TokenImage } from "@/components/app/TokenImage";
import { KaratLaunchpadAbi, KaratRouterAbi, KaratTokenAbi } from "@/lib/abi";
import { hopsToAsset } from "@/lib/route";
import { KARAT, UNCONFIGURED, ECONOMICS, explorerTx } from "@/lib/chain";
import { ORDERED, depthWarning, ETH_USD } from "@/lib/pairAssets";
import { Q, Q_READY } from "@/lib/qchain";
import { QIdentityAbi } from "@/lib/qabi";
import { ensureKeyring, newVault, identityDraft, adoptDraft, hasKeyring, exportBackup } from "@/lib/keyring";
import { COPY } from "@/lib/content";
import { Scramble } from "@/components/q/Scramble";
import { Hold } from "@/components/q/Hold";
import { ScoreRing } from "@/components/q/SafestCoins";
import { QMark } from "@/components/q/Nav";

type Step = "idle" | "swap" | "approve" | "create" | "identity" | "done" | "error";

export default function LaunchPage() {
  const { address, isConnected } = useAccount();
  const client = usePublicClient();
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [desc, setDesc] = useState("");
  const [links, setLinks] = useState(false);
  const [site, setSite] = useState("");
  const [xUrl, setXUrl] = useState("");
  const [logoURI, setLogoURI] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [assetAddr, setAssetAddr] = useState(ORDERED[0]?.address ?? "");
  const [buyUsd, setBuyUsd] = useState(10);
  const [step, setStep] = useState<Step>("idle");
  const [err, setErr] = useState("");
  const [result, setResult] = useState<{ token: Hex; tx: Hex; vaultId: Hex; root: Hex; idTx?: Hex } | null>(null);
  const nonce = useMemo(() => Math.random().toString(36).slice(2), []);
  const [kr, setKr] = useState(false);
  useEffect(() => { setKr(hasKeyring()); }, []);

  const asset = useMemo(() => ORDERED.find((a) => a.address === assetAddr), [assetAddr]);
  const warning = asset ? depthWarning(asset) : null;
  const pad = KARAT.launchpad as `0x${string}`;
  // the launchpad requires an opening buy in the paired asset (it reverts on zero), capped at 1 % of supply
  const firstBuy = asset && asset.priceUsd > 0 ? (buyUsd / asset.priceUsd).toFixed(8) : "0";
  let firstBuyRaw = 0n;
  try { firstBuyRaw = parseUnits(firstBuy, asset?.decimals ?? 18); } catch { firstBuyRaw = 0n; }
  const assetBal = useReadContract({ address: assetAddr as `0x${string}`, abi: KaratTokenAbi, functionName: "balanceOf", args: address ? [address] : undefined, query: { enabled: !!address && !UNCONFIGURED, refetchInterval: 15_000 } });
  const hasFunds = ((assetBal.data as bigint | undefined) ?? 0n) >= firstBuyRaw && firstBuyRaw > 0n;
  // no stock in the wallet? pay the opening buy in ETH: we swap it into the paired asset first
  const ethIn = parseEther(((buyUsd * 1.12) / ETH_USD).toFixed(8));
  const ethBal = useBalance({ address, query: { enabled: !!address, refetchInterval: 15_000 } });
  const hasEth = (ethBal.data?.value ?? 0n) >= ethIn + parseEther("0.0003");
  const canPay = hasFunds || hasEth;

  const allowance = useReadContract({ address: assetAddr as `0x${string}`, abi: KaratTokenAbi, functionName: "allowance", args: address ? [address, pad] : undefined, query: { enabled: !!address && !UNCONFIGURED } });
  const needsApprove = firstBuyRaw > 0n && ((allowance.data as bigint | undefined) ?? 0n) < firstBuyRaw;
  const { writeContractAsync } = useWriteContract();

  async function onPick(file?: File) {
    if (!file) return; setUploadError("");
    if (!file.type.startsWith("image/")) { setUploadError("Use a PNG, JPG, GIF or WebP picture."); return; }
    setUploading(true);
    try {
      const png = await squarePng(file, 512);
      const body = new FormData(); body.append("file", png, `logo.${png.type.split("/")[1] ?? "png"}`);
      const r = await fetch("/api/upload", { method: "POST", body }); const j = await r.json();
      if (!r.ok || !j.url) throw new Error(j.error || "Upload failed.");
      setLogoURI(j.url);
    } catch (e) { setUploadError(e instanceof Error ? e.message : "Upload failed."); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  const ready = isConnected && !UNCONFIGURED && name.trim().length > 0 && symbol.trim().length > 0 && !!asset && !!logoURI && canPay;

  async function launch() {
    if (!ready || !client || !address) return;
    setErr("");
    try {
      // 0. keys first, in this browser: a fresh dev vault and the identity tree
      const k = ensureKeyring();
      const draft = identityDraft(k, nonce);
      const root = draft.tree.root as Hex;
      const vault = newVault(k, `${symbol.toUpperCase()} dev vault`);
      // 1. opening buy funds: use the stock already held, or swap ETH into it
      let buyRaw = firstBuyRaw;
      if (!hasFunds) {
        setStep("swap");
        const path = hopsToAsset(assetAddr);
        if (!path.length) throw new Error(`No ETH route to ${asset?.symbol}. Pick another stock.`);
        const sh = await writeContractAsync({ address: KARAT.router as `0x${string}`, abi: KaratRouterAbi, functionName: "swapExactInput", args: [path as never, ethIn, 0n, address], value: ethIn });
        await client.waitForTransactionReceipt({ hash: sh });
        const got = await client.readContract({ address: assetAddr as `0x${string}`, abi: KaratTokenAbi, functionName: "balanceOf", args: [address] });
        if (got === 0n) throw new Error("The ETH swap returned nothing. Try another stock.");
        if (got < buyRaw) buyRaw = got;
      }
      // 2. approve the opening buy
      const allowed = await client.readContract({ address: assetAddr as `0x${string}`, abi: KaratTokenAbi, functionName: "allowance", args: [address, pad] });
      if (allowed < buyRaw) {
        setStep("approve");
        const h = await writeContractAsync({ address: assetAddr as `0x${string}`, abi: KaratTokenAbi, functionName: "approve", args: [pad, buyRaw] });
        await client.waitForTransactionReceipt({ hash: h });
      }
      // 2. the coin + its pool against the stock
      setStep("create");
      const meta = desc || site || xUrl ? `${logoURI}#${encodeURIComponent(JSON.stringify({ d: desc, s: site, x: xUrl }))}` : logoURI;
      const tx = await writeContractAsync({ address: pad, abi: KaratLaunchpadAbi, functionName: "create", args: [name.trim(), symbol.trim().toUpperCase(), meta, assetAddr as `0x${string}`, 20_000, 100_000, buyRaw] });
      const rc = await client.waitForTransactionReceipt({ hash: tx });
      let token: Hex | null = null;
      for (const log of rc.logs) {
        try { const ev = decodeEventLog({ abi: KaratLaunchpadAbi, data: log.data, topics: log.topics }); if (ev.eventName === "Launched") { token = (ev.args as { token: Hex }).token; break; } } catch { /* other log */ }
      }
      if (!token) throw new Error("Launched, but the token address was not found in the receipt. Check the transaction.");
      adoptDraft(k, nonce, token);
      // 3. post-quantum identity on chain
      let idTx: Hex | undefined;
      if (Q_READY && Q.identity) {
        setStep("identity");
        idTx = await writeContractAsync({ address: Q.identity, abi: QIdentityAbi, functionName: "register", args: [token, root] });
        await client.waitForTransactionReceipt({ hash: idTx });
      }
      await fetch("/api/coin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, vaultId: vault.vaultId, root, pairAsset: assetAddr, creator: address, symbol }) }).catch(() => {});
      setResult({ token, tx, vaultId: vault.vaultId as Hex, root, idTx });
      setStep("done");
    } catch (e) {
      setStep("error");
      setErr(e instanceof Error ? (e.message.split("\n")[0].slice(0, 220)) : "Something went wrong.");
    }
  }

  const score = 35; // dev-vault part, from the first block

  return (
    <div className="wrap" style={{ padding: "48px 0 80px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) minmax(0, .8fr)", gap: 40, alignItems: "start" }}>
        <div>
          <Scramble as="h1" className="h-l" text="launch a coin." />
          <p className="lede" style={{ marginTop: 16 }}>{COPY.launch.lede}</p>

          {step === "done" && result ? (
            <div className="panel seal" style={{ padding: 28, marginTop: 28 }}>
              <div className="chip ice">live</div>
              <h2 className="h-m" style={{ marginTop: 14 }}>${symbol.toUpperCase()} is live. dev vault locked.</h2>
              <p style={{ color: "var(--ink2)", marginTop: 10 }}>Your coin is trading on Robinhood Chain against {asset?.symbol}, with its dev vault and post-quantum identity on chain.</p>
              <div className="mono" style={{ fontSize: 12, color: "var(--mute)", marginTop: 16, display: "grid", gap: 6 }}>
                <div>token <a href={`/t/${result.token}`} style={{ color: "var(--ink)" }}>{result.token}</a></div>
                <div>dev vault <span style={{ color: "var(--ice)" }}>{result.vaultId.slice(0, 18)}…</span></div>
                <div>identity root <span>{result.root.slice(0, 18)}…</span>{result.idTx && <a href={explorerTx(result.idTx)} target="_blank" rel="noreferrer" style={{ marginLeft: 8 }}>tx ↗</a>}</div>
              </div>
              <div className="panel2" style={{ padding: 16, marginTop: 18, fontSize: 13, color: "var(--ink2)" }}>
                <b style={{ color: "var(--a)" }}>Save your vault backup now.</b> The vault key and the identity live only in this browser. Lose them and nobody, including us, can open your vault or sign as this coin.
                <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
                  <button className="btn sm" onClick={() => download(`qhost-backup-${symbol.toLowerCase()}.json`, exportBackup(ensureKeyring()))}>Download backup</button>
                  <Link className="btn sm" href="/bunker">Open the vault page</Link>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
                <Link className="btn pri" href={`/t/${result.token}`}>Open ${symbol.toUpperCase()} →</Link>
                <a className="btn" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(`$${symbol.toUpperCase()} is live on qHOST, the first quantum-resistant launchpad on Robinhood Chain. dev vault locked.\n\nhttps://qhost.world/t/${result.token}`)}`}>Post on X</a>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => e.preventDefault()} style={{ display: "grid", gap: 20, marginTop: 28 }}>
              <div
                className="panel2" style={{ padding: 22, display: "flex", gap: 18, alignItems: "center", cursor: "pointer", border: "1px dashed var(--line2)" }}
                onClick={() => fileRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onPick(e.dataTransfer.files?.[0]); }}
              >
                <div style={{ width: 64, height: 64, borderRadius: 12, background: "#0b0c0d", border: "1px solid var(--line2)", display: "grid", placeItems: "center", overflow: "hidden" }}>
                  {logoURI ? <TokenImage uri={logoURI} symbol={symbol || "?"} size={64} /> : <span className="mono" style={{ color: "var(--mute)" }}>{uploading ? "…" : "img"}</span>}
                </div>
                <div><div style={{ fontWeight: 500 }}>Drop a picture</div><div style={{ fontSize: 13, color: "var(--mute)" }}>or click to choose. square works best</div>{uploadError && <div style={{ fontSize: 12, color: "var(--r)", marginTop: 4 }}>{uploadError}</div>}</div>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onPick(e.target.files?.[0])} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <label className="field"><span>Name</span><input className="input" placeholder="Q Day" value={name} maxLength={32} onChange={(e) => setName(e.target.value)} /></label>
                <label className="field"><span>Ticker</span><div style={{ position: "relative" }}><span className="mono" style={{ position: "absolute", left: 14, top: 13, color: "var(--mute)" }}>$</span><input className="input mono" style={{ paddingLeft: 28 }} placeholder="QDAY" maxLength={10} value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} /></div></label>
              </div>
              <label className="field"><span>What is it</span><textarea className="input" placeholder="One or two lines people will see on the coin page" value={desc} maxLength={280} onChange={(e) => setDesc(e.target.value)} /></label>
              <button type="button" className="mono" style={{ textAlign: "left", fontSize: 12.5, color: "var(--mute)" }} onClick={() => setLinks((v) => !v)}>{links ? "−" : "+"} Links (optional)</button>
              {links && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <input className="input" placeholder="https://" value={site} onChange={(e) => setSite(e.target.value)} />
                <input className="input" placeholder="https://x.com/" value={xUrl} onChange={(e) => setXUrl(e.target.value)} />
              </div>}
              <div className="field">
                <span>Paired against</span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {ORDERED.slice(0, 10).map((a) => (
                    <button type="button" key={a.address} className={`chip ${a.address === assetAddr ? "ice" : ""}`} style={{ height: 32, padding: "0 12px", fontSize: 12.5 }} onClick={() => setAssetAddr(a.address)}>{a.symbol}</button>
                  ))}
                </div>
                {warning && <div className="mono" style={{ fontSize: 11.5, color: "var(--a)" }}>{warning}</div>}
              </div>
              <div className="field">
                <span>Opening buy</span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {[2, 10, 25, 40].map((v) => (
                    <button type="button" key={v} className={`chip ${buyUsd === v ? "ice" : ""}`} style={{ height: 32, padding: "0 12px", fontSize: 12.5 }} onClick={() => setBuyUsd(v)}>${v} · {asset ? (v / asset.priceUsd).toFixed(4) : "0"} {asset?.symbol}</button>
                  ))}
                </div>
                <div className="mono" style={{ fontSize: 11.5, color: isConnected && !canPay ? "var(--a)" : "var(--mute)" }}>
                  {isConnected && !canPay
                    ? `this wallet needs about $${Math.ceil(buyUsd * 1.12)} of ETH (or ${firstBuy} ${asset?.symbol}) for the opening buy.`
                    : isConnected && !hasFunds
                      ? `paid in ETH: we swap about $${Math.ceil(buyUsd * 1.12)} of ETH into ${asset?.symbol} for you, then open the pool.`
                      : `every pool opens with a first buy in its paired stock, capped at 1 % of supply. pay it in ETH or in the stock.`}
                </div>
              </div>
              <div style={{ marginTop: 6 }}>
                {!isConnected ? <ConnectButton full /> : (
                  <Hold
                    label={step === "idle" || step === "error" ? (!logoURI ? "Add a picture to launch" : !name.trim() || !symbol.trim() ? "Name and ticker first" : !canPay ? "Not enough ETH for the opening buy" : "Hold to launch") : step === "swap" ? `swapping ETH into ${asset?.symbol}…` : step === "approve" ? "approving the first buy…" : step === "create" ? "creating the coin and its pool…" : "writing the identity root…"}
                    holdLabel="keep holding…"
                    disabled={!ready || (step !== "idle" && step !== "error")}
                    onDone={launch}
                  />
                )}
                <div className="mono" style={{ fontSize: 11.5, color: "var(--mute)", marginTop: 10 }}>
                  Network fees only. Pool fee 2 %, 10 % of it to you as creator, the rest to holders in {asset?.symbol ?? "the stock"}. Opening valuation ${ECONOMICS.openingFdvUsd.toLocaleString("en-US")}.
                  {!kr && " A fresh vault key is made in this browser when you launch."}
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
              <ScoreRing n={score} />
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
