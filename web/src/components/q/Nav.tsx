"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConnectButton } from "@/components/app/ConnectButton";
import { NAV, NAV_MORE } from "@/lib/nav";
import { BRAND } from "@/lib/brand";
import { CA } from "./CA";

export function QMark({ size = 22 }: { size?: number }) {
  const g: [number, number][] = [[3,1],[4,1],[5,1],[6,1],[7,1],[2,2],[3,2],[4,2],[5,2],[6,2],[7,2],[8,2],[2,3],[3,3],[4,3],[5,3],[6,3],[7,3],[8,3],[2,4],[3,4],[4,4],[5,4],[6,4],[7,4],[8,4],[2,5],[3,5],[4,5],[5,5],[6,5],[7,5],[8,5],[2,6],[3,6],[4,6],[5,6],[6,6],[7,6],[8,6],[2,7],[3,7],[4,7],[5,7],[6,7],[7,7],[8,7],[2,8],[3,8],[5,8],[7,8],[8,8],[2,9],[5,9],[8,9]];
  return (
    <svg width={size} height={size} viewBox="0 0 11 11" aria-hidden>
      <rect width="11" height="11" rx="2.2" fill="#000" />
      {g.map(([x, y], i) => <rect key={i} x={x} y={y} width="1" height="1" fill="#eceef0" />)}
      <rect x="3" y="3" width="1" height="1" fill="#000" /><rect x="6" y="3" width="1" height="1" fill="#000" />
    </svg>
  );
}

export function Nav() {
  const path = usePathname();
  return (
    <header className="nav">
      <div className="wrap in">
        <Link href="/" className="brand" aria-label="qHOST home"><QMark size={26} /></Link>
        <nav className="links">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={path === n.href ? "on" : ""}>{n.label}</Link>
          ))}
        </nav>
        <div className="right">
          <CA compact />
          <a className="ico" href={BRAND.social.github} target="_blank" rel="noreferrer" aria-label="GitHub: source code" title="Source code on GitHub"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" /></svg></a>
          <a className="ico" href={BRAND.social.x} target="_blank" rel="noreferrer" aria-label="X">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z" /></svg>
          </a>
          <ConnectButton />
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer style={{ borderTop: "1px solid var(--line)", padding: "40px 0 60px" }}>
      <div className="wrap" style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <QMark size={20} />
          <span style={{ fontWeight: 700 }}>qHOST</span>
          <span className="onchain" style={{ marginLeft: 10, marginTop: 0 }}>vaults on Elysium and Robinhood Chain</span>
        </div>
        <nav style={{ display: "flex", gap: 18, fontSize: 13, color: "var(--mute)", flexWrap: "wrap" }}>
          {[...NAV, ...NAV_MORE].map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
          <a href={BRAND.social.github} target="_blank" rel="noreferrer" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" /></svg> GitHub</a>
          <a href={BRAND.social.x} target="_blank" rel="noreferrer">X</a>
        </nav>
        <p className="mono" style={{ fontSize: 11.5, color: "var(--mute)", width: "100%", margin: 0 }}>
          quantum-resistant, not quantum-proof. hash-based signatures are the most conservative choice we know of, but no one can promise what future math finds.
        </p>
      </div>
    </footer>
  );
}
