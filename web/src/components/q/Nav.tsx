"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConnectButton } from "@/components/app/ConnectButton";
import { NAV } from "@/lib/nav";
import { BRAND } from "@/lib/brand";

export function QMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="7" fill="#000" />
      <g fill="#eceef0" transform="translate(1.5 0)">
        <rect x="5" y="3" width="6" height="5" rx="1" opacity=".28" />
        <rect x="5" y="9.5" width="6" height="5" rx="1" opacity=".48" />
        <rect x="5" y="16" width="6" height="5" rx="1" opacity=".7" />
        <rect x="5" y="22.5" width="6" height="6.5" rx="1" />
        <rect x="12.5" y="22.5" width="6" height="6.5" rx="1" />
        <rect x="20" y="22.5" width="7" height="6.5" rx="1" />
      </g>
    </svg>
  );
}

export function Nav() {
  const path = usePathname();
  return (
    <header className="nav">
      <div className="wrap in">
        <Link href="/" className="brand"><QMark /> <span>qOMPUTE</span></Link>
        <nav className="links">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={path === n.href ? "on" : ""}>{n.label}</Link>
          ))}
        </nav>
        <div className="right">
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
          <span style={{ fontWeight: 700 }}>qOMPUTE</span>
          <span className="chip" style={{ marginLeft: 8 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/robinhood.svg" alt="" /> live on Robinhood Chain
          </span>
        </div>
        <nav style={{ display: "flex", gap: 18, fontSize: 13, color: "var(--mute)" }}>
          {NAV.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
          <a href={BRAND.social.x} target="_blank" rel="noreferrer">X</a>
        </nav>
        <p className="mono" style={{ fontSize: 11.5, color: "var(--mute)", width: "100%", margin: 0 }}>
          quantum-resistant, not quantum-proof. hash-based signatures are the most conservative choice we know of, but no one can promise what future math finds.
        </p>
      </div>
    </footer>
  );
}
