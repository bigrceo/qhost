import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { shareScan, scoreColor } from "@/lib/shareScan";
import { isSolanaAddress } from "@/lib/solscan";

export const revalidate = 0;

type P = { params: Promise<{ addr: string }> };
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { addr } = await params;
  const s = await shareScan(addr);
  const title = s ? `${s.score}/100 exposed on q-day` : "q-day exposure score";
  const description = s ? `${short(addr)} holds $${Math.round(s.totalUsd).toLocaleString("en-US")} behind a key a quantum computer could break. Scan yours on qHOST.` : "Scan a Solana wallet on qHOST.";
  // one pre-rendered card per score: rendering on the fly runs past the Worker's CPU limit
  const images = s ? [{ url: `https://qhost.world/og/score/${Math.max(0, Math.min(99, s.score))}.jpg`, width: 1200, height: 630 }] : undefined;
  return { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };
}

export default async function SharePage({ params }: P) {
  const { addr } = await params;
  if (!isSolanaAddress(addr)) notFound();
  const s = await shareScan(addr);
  return (
    <div className="wrap" style={{ padding: "48px 0 80px", maxWidth: 820 }}>
      <div className="mono" style={{ fontSize: 12, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--ice)" }}>q-day exposure score</div>
      {s ? (
        <>
          <div style={{ fontSize: "clamp(96px, 20vw, 200px)", fontWeight: 600, letterSpacing: "-.06em", lineHeight: 1, marginTop: 14, color: scoreColor(s.score) }}>{s.score}<span style={{ fontSize: "0.3em", color: "var(--mute)", letterSpacing: "-.02em" }}>/100</span></div>
          <div className="h-m" style={{ marginTop: 8 }}>{s.verdict}</div>
          <div className="mono" style={{ fontSize: 13, color: "var(--mute)", marginTop: 10, overflowWrap: "anywhere" }}>{addr} · Solana</div>
          <div className="panel" style={{ marginTop: 28, padding: "6px 22px" }}>
            {[["holds", `${s.sol.toLocaleString("en-US", { maximumFractionDigits: 4 })} SOL`], ["at risk on q-day", `$${Math.round(s.totalUsd).toLocaleString("en-US")}`], ["public key", "public since its first transaction"]].map(([a, b]) => (
              <div key={a} style={{ display: "flex", justifyContent: "space-between", gap: 16, padding: "14px 0", borderTop: "1px solid var(--line)", fontSize: 14.5 }}><span style={{ color: "var(--mute)" }}>{a}</span><span>{b}</span></div>
            ))}
          </div>
          <p className="mono" style={{ fontSize: 11.5, color: "var(--mute)", marginTop: 10 }}>counts SOL only. read from chain, refreshed every ten minutes.</p>
        </>
      ) : (
        <p className="lede" style={{ marginTop: 16 }}>The Solana nodes did not answer just now. Reload in a few seconds.</p>
      )}
      <div style={{ display: "flex", gap: 10, marginTop: 28, flexWrap: "wrap" }}>
        <Link className="btn pri" href="/scan">Scan your wallet ⌕</Link>
        <Link className="btn" href="/board">See the leaderboard</Link>
      </div>
    </div>
  );
}
