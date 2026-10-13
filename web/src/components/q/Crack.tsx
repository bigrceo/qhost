"use client";
import { useState } from "react";

/**
 * "Crack a key": a toy elliptic curve y² = x³ + 7 over a tiny prime field, the same
 * form as secp256k1. A classical computer brute-forces the discrete log in a blink
 * at this size, which is the whole point: the only thing protecting a real key is size,
 * and Shor's algorithm removes that protection.
 */
const P = 10007;
type Pt = [number, number] | null;
const mod = (a: number, m = P) => ((a % m) + m) % m;
function inv(a: number) { let [g, x, , m] = [mod(a), 1, 0, P]; let [o, ox] = [m, 0]; while (g) { const q = Math.floor(o / g); [o, g] = [g, o - q * g]; [ox, x] = [x, ox - q * x]; } return mod(ox); }
function add(a: Pt, b: Pt): Pt {
  if (!a) return b; if (!b) return a;
  if (a[0] === b[0] && mod(a[1] + b[1]) === 0) return null;
  const l = a[0] === b[0] ? mod((3 * a[0] * a[0]) * inv(2 * a[1])) : mod((b[1] - a[1]) * inv(b[0] - a[0]));
  const x = mod(l * l - a[0] - b[0]);
  return [x, mod(l * (a[0] - x) - a[1])];
}
function mul(k: number, g: Pt): Pt { let r: Pt = null, q = g; while (k > 0) { if (k & 1) r = add(r, q); q = add(q, q); k >>= 1; } return r; }
function findG(): Pt { for (let x = 1; x < P; x++) { const rhs = mod(x * x * x + 7); for (let y = 1; y < P; y++) if (mod(y * y) === rhs) return [x, y]; } return null; }
const G = findG();
/** order of G: the private key is picked below it, so the walk recovers exactly that key */
const ORDER = (() => { let q: Pt = G, n = 1; while (q && n < 30000) { q = add(q, G); n++; } return n; })();

export function Crack() {
  const [priv, setPriv] = useState<number | null>(null);
  const [pub, setPub] = useState<Pt>(null);
  const [found, setFound] = useState<{ k: number; ms: number; steps: number } | null>(null);
  const [running, setRunning] = useState(false);
  function make() { const k = 2 + Math.floor(Math.random() * Math.max(2, Math.min(9000, ORDER - 3))); setPriv(k); setPub(mul(k, G)); setFound(null); }
  function crack() {
    if (!pub) return; setRunning(true);
    setTimeout(() => {
      const t0 = performance.now(); let q: Pt = G; let k = 1;
      while (q && (q[0] !== pub[0] || q[1] !== pub[1]) && k < 20000) { q = add(q, G); k++; }
      setFound({ k, ms: performance.now() - t0, steps: k }); setRunning(false);
    }, 30);
  }
  return (
    <div>
      <h1 className="h-l">crack a key.</h1>
      <p className="lede" style={{ marginTop: 16 }}>A real attack on toy elliptic-curve keys (y² = x³ + 7, the curve behind Bitcoin and Ethereum wallets; Solana uses a sibling curve with the same weakness), over a field so small your laptop can walk it. Real keys are 2²⁵⁶ bigger. A quantum computer running Shor&apos;s algorithm doesn&apos;t care about the size.</p>
      <div className="panel" style={{ padding: 24, marginTop: 24, display: "grid", gap: 16 }}>
        <div style={{ display: "flex", gap: 8 }}><button className="btn" onClick={make}>1. Make a wallet</button><button className="btn pri" disabled={!pub || running} onClick={crack}>{running ? "walking the curve…" : "2. Derive the private key"}</button></div>
        {pub && <div className="mono" style={{ fontSize: 13, display: "grid", gap: 6 }}>
          <div><span className="mute">curve</span> y² = x³ + 7 mod {P}</div>
          <div><span className="mute">public key</span> ({pub[0]}, {pub[1]}) <span className="chip ice" style={{ marginLeft: 8 }}>visible on chain</span></div>
          <div><span className="mute">private key</span> {found ? <span style={{ color: "var(--r)" }}>{found.k} · derived in {found.ms.toFixed(1)} ms after {found.steps.toLocaleString("en-US")} steps</span> : <span>●●●●</span>}</div>
          {found && priv !== null && <div style={{ color: found.k === priv ? "var(--r)" : "var(--a)" }}>{found.k === priv ? "that is the real private key. the wallet is open." : "collision on a tiny curve; try again."}</div>}
        </div>}
        <p className="mono" style={{ fontSize: 11.5, color: "var(--mute)", margin: 0 }}>Estimated at around 2,330 logical qubits for a 256-bit curve (Roetteler et al., 2017). That machine doesn&apos;t exist today. The watchtower tracks how close it is.</p>
      </div>
    </div>
  );
}
