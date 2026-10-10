"use client";

import { useMemo, useRef, useState } from "react";
import { parseUnits } from "viem";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Reveal } from "@/components/motion/Reveal";
import { Eyebrow } from "@/components/ui/Button";
import { TokenIcon } from "@/components/app/TokenIcon";
import { TokenImage } from "@/components/app/TokenImage";
import { ConnectButton } from "@/components/app/ConnectButton";
import { KaratLaunchpadAbi, KaratTokenAbi } from "@/lib/abi";
import { KARAT, UNCONFIGURED, ECONOMICS } from "@/lib/chain";
import { NAV } from "@/lib/nav";
import { ORDERED, depthWarning, SCANNED_AT } from "@/lib/pairAssets";
import { usd } from "@/lib/reward";

export default function LaunchPage() {
  const { address, isConnected } = useAccount();
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [logoURI, setLogoURI] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function onPick(file?: File) {
    if (!file) return;
    setUploadError("");
    if (!file.type.startsWith("image/")) {
      setUploadError("That file is not an image.");
      return;
    }
    setUploading(true);
    try {
      const png = await squarePng(file, 512);
      const body = new FormData();
      body.append("file", png, "logo.png");
      const r = await fetch("/api/upload", { method: "POST", body });
      const j = await r.json();
      if (!r.ok || !j.url) throw new Error(j.error || "Upload failed.");
      setLogoURI(j.url);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }
  const [assetAddr, setAssetAddr] = useState(ORDERED[0]?.address ?? "");
  const [feePct, setFeePct] = useState(2);
  const [creatorPct, setCreatorPct] = useState(0);
  const [firstBuy, setFirstBuy] = useState("0.05");

  const asset = useMemo(
    () => ORDERED.find((a) => a.address === assetAddr),
    [assetAddr],
  );
  const warning = asset ? depthWarning(asset) : null;
  const pad = KARAT.launchpad as `0x${string}`;

  let firstBuyRaw = 0n;
  try {
    firstBuyRaw = parseUnits(firstBuy || "0", asset?.decimals ?? 18);
  } catch {
    firstBuyRaw = 0n;
  }

  const allowance = useReadContract({
    address: assetAddr as `0x${string}`,
    abi: KaratTokenAbi,
    functionName: "allowance",
    args: address ? [address, pad] : undefined,
    query: { enabled: !!address && !UNCONFIGURED },
  });
  const approved = ((allowance.data as bigint | undefined) ?? 0n) >= firstBuyRaw && firstBuyRaw > 0n;

  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: mining, isSuccess } = useWaitForTransactionReceipt({ hash });

  const openingUsd = ECONOMICS.openingFdvUsd;
  const ready = name.trim() && symbol.trim() && firstBuyRaw > 0n && asset;

  return (
    <>
      <Header nav={NAV} ctaLabel="Markets" ctaHref="/" ctaVariant="dark" activeHref="/launch" wallet />
      <main className="relative isolate px-5 pb-24 pt-[130px] sm:pb-32">
        <div
          aria-hidden
          className="gold-glow-top pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] opacity-50"
        />
        <div className="mx-auto max-w-[760px]">
          <Reveal>
            <Eyebrow>One transaction</Eyebrow>
          </Reveal>
          <Reveal delay={0.1}>
            <h1 className="mt-5 text-[34px] sm:text-[48px] lg:text-[56px]">Launch a token</h1>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-4 max-w-[540px] text-[16px] leading-relaxed text-muted">
              The whole supply goes into a Uniswap v4 pool the moment you launch, as two
              positions nobody can take back. You get no allocation: your opening buy is
              capped at 1% of the supply, like every other buy for the first five minutes.
            </p>
          </Reveal>

          <Reveal delay={0.3}>
            <div className="mt-10 space-y-4 rounded-[24px] bg-panel p-7 sm:p-8">
              <Field label="Name">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={64}
                  placeholder="Solid Gold Doge"
                  className={inputClass}
                />
              </Field>

              <Field label="Ticker">
                <input
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                  maxLength={16}
                  placeholder="SGDOGE"
                  className={inputClass}
                />
              </Field>

              <Field label="Image">
                <div
                  className="flex items-center gap-4"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    onPick(e.dataTransfer.files?.[0]);
                  }}
                >
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="shrink-0 rounded-full transition-transform duration-200 hover:scale-[1.04]"
                    aria-label="Upload an image"
                  >
                    <TokenImage uri={logoURI} symbol={symbol || "?"} size={56} />
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="shrink-0 rounded-full bg-white/[.06] px-5 py-3 text-[15px] font-medium text-ink ring-1 ring-inset ring-white/10 transition-transform duration-200 hover:scale-[1.02] disabled:opacity-50"
                  >
                    {uploading ? "Uploading…" : logoURI ? "Replace image" : "Upload image"}
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => onPick(e.target.files?.[0])}
                  />
                </div>
                <input
                  value={logoURI}
                  onChange={(e) => setLogoURI(e.target.value.trim())}
                  maxLength={256}
                  placeholder="or paste a link: https://..."
                  className={`${inputClass} mt-3`}
                />
                {uploadError && <p className="mt-2 text-[13px] text-red">{uploadError}</p>}
                <p className="mt-2 text-[12px] text-muted-2">
                  Upload a PNG, JPEG, WebP or GIF, or drop it on the circle. It is cropped to
                  a square and hosted for you, and its link is stored on chain with the
                  token: the first thing anyone sees, here and everywhere the token is
                  shared.
                </p>
              </Field>

              <Field label="Paid in">
                <div className="grid gap-2 sm:grid-cols-2">
                  {ORDERED.map((a) => (
                    <button
                      key={a.address}
                      onClick={() => setAssetAddr(a.address)}
                      className={`flex items-center justify-between gap-3 rounded-[12px] px-4 py-3 text-left transition-transform duration-200 hover:scale-[1.01] ${
                        assetAddr === a.address
                          ? "bg-panel-gold ring-1 ring-inset ring-line-gold"
                          : "bg-black/40 ring-1 ring-inset ring-white/10"
                      } ${a.thin ? "opacity-70" : ""}`}
                    >
                      <span className="flex items-center gap-2">
                        <TokenIcon symbol={a.symbol} size={20} />
                        <span className="text-[15px] font-medium text-ink">{a.symbol}</span>
                      </span>
                      <span className="text-right">
                        <span className="block text-[12px] text-muted">
                          {usd(a.depth1pctUsd)} depth
                        </span>
                        {a.thin && (
                          <span className="block text-[11px] text-orange">thin</span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-[12px] text-muted-2">
                  Depth is the order size that moves that asset&apos;s price by 1%, measured
                  from live pools on{" "}
                  {new Date(SCANNED_AT).toLocaleDateString("en-US", { month: "long", day: "numeric" })}.
                  It is a first-order estimate and it overstates when liquidity thins out
                  next to the current price.
                </p>
              </Field>

              {warning && (
                <div className="rounded-[12px] bg-orange/10 p-4 ring-1 ring-inset ring-orange/30">
                  <p className="text-[13px] leading-relaxed text-orange-2">{warning}</p>
                </div>
              )}

              <Field label={`Trading fee: ${feePct.toFixed(1)}%`}>
                <input
                  type="range"
                  min={ECONOMICS.minFeePips / 10_000}
                  max={ECONOMICS.maxFeePips / 10_000}
                  step={0.1}
                  value={feePct}
                  onChange={(e) => setFeePct(Number(e.target.value))}
                  className="w-full accent-[#f5be09]"
                />
              </Field>

              <Field label={`Your share of every fee: ${creatorPct.toFixed(0)}%`}>
                <input
                  type="range"
                  min={0}
                  max={ECONOMICS.maxCreatorSharePips / 10_000}
                  step={1}
                  value={creatorPct}
                  onChange={(e) => setCreatorPct(Number(e.target.value))}
                  className="w-full accent-[#f5be09]"
                />
                <p className="mt-2 text-[12px] text-muted-2">
                  Taken out of the holders&apos; {ECONOMICS.holderSharePips / 10_000} points.
                  At {creatorPct}% : holders{" "}
                  {ECONOMICS.holderSharePips / 10_000 - creatorPct}%, you {creatorPct}%,
                  protocol 30%.
                </p>
              </Field>

              <Field label={`Opening buy (${asset?.symbol ?? ""})`}>
                <input
                  value={firstBuy}
                  onChange={(e) => setFirstBuy(e.target.value)}
                  inputMode="decimal"
                  className={inputClass}
                />
                <p className="mt-2 text-[12px] text-muted-2">
                  The token opens at a fixed {usd(openingUsd)} valuation, denominated in{" "}
                  {asset?.symbol} at launch. Your opening buy pays the base fee, not the
                  launch tax, but it is capped at 1% of the supply like anyone else&apos;s.
                </p>
              </Field>

              {!isConnected ? (
                <ConnectButton full />
              ) : UNCONFIGURED ? (
                <p className="text-[14px] text-muted">No deployment configured.</p>
              ) : (
                <div className="space-y-2">
                  {!approved && (
                    <button
                      onClick={() =>
                        writeContract({
                          address: assetAddr as `0x${string}`,
                          abi: KaratTokenAbi,
                          functionName: "approve",
                          args: [pad, firstBuyRaw],
                        })
                      }
                      className="w-full rounded-full bg-white/[.06] px-6 py-3 text-[15px] font-medium text-ink ring-1 ring-inset ring-white/10 transition-transform duration-200 hover:scale-[1.01]"
                    >
                      1. Approve {asset?.symbol}
                    </button>
                  )}
                  <button
                    disabled={!ready || !approved || isPending || mining}
                    onClick={() =>
                      writeContract({
                        address: pad,
                        abi: KaratLaunchpadAbi,
                        functionName: "create",
                        args: [
                          name,
                          symbol,
                          logoURI,
                          assetAddr as `0x${string}`,
                          Math.round(feePct * 10_000),
                          Math.round(creatorPct * 10_000),
                          firstBuyRaw,
                        ],
                      })
                    }
                    className="w-full rounded-full px-6 py-3 text-[15px] font-medium text-black transition-transform duration-200 hover:scale-[1.01] disabled:opacity-40"
                    style={{
                      backgroundImage:
                        "linear-gradient(110deg, #ffd34d 0%, #f5be09 55%, #ecb500 100%)",
                    }}
                  >
                    {isPending || mining ? "Launching…" : approved ? "2. Launch" : "Launch"}
                  </button>
                </div>
              )}

              {error && (
                <p className="text-[13px] leading-relaxed text-red">
                  {error.message.includes("FirstBuyTooLarge")
                    ? "That opening buy would take more than 1% of the supply. Lower it."
                    : "The chain refused this launch. Check the fields and your balance."}
                </p>
              )}
              {isSuccess && <p className="text-[13px] text-green">Launched.</p>}
            </div>
          </Reveal>
        </div>
      </main>
      <Footer bare />
    </>
  );
}

/** Recadre au centre en carré et réduit à `size` px, en PNG. */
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
  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("Could not encode the image."))), "image/png"),
  );
}

const inputClass =
  "w-full rounded-[12px] bg-black/40 px-4 py-3 text-[16px] text-ink ring-1 ring-inset ring-white/10 outline-none focus:ring-accent/40";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[13px] font-medium text-muted">{label}</label>
      <div className="mt-2">{children}</div>
    </div>
  );
}
