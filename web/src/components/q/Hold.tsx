"use client";
import { useRef, useState } from "react";

/** Press-and-hold button. Fires `onDone` after `ms` of continuous hold. */
export function Hold({ label, holdLabel = "keep holding…", ms = 1100, disabled, onDone }: { label: string; holdLabel?: string; ms?: number; disabled?: boolean; onDone: () => void }) {
  const [p, setP] = useState(0);
  const raf = useRef(0); const t0 = useRef(0); const fired = useRef(false);
  const start = () => {
    if (disabled) return;
    fired.current = false; t0.current = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0.current) / ms); setP(k);
      if (k >= 1) { if (!fired.current) { fired.current = true; onDone(); } setP(0); return; }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  const stop = () => { cancelAnimationFrame(raf.current); setP(0); };
  return (
    <button className="hold" disabled={disabled} onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}>
      <span className="fill" style={{ width: `${p * 100}%` }} />
      <span>{p > 0 ? holdLabel : label}</span>
    </button>
  );
}
