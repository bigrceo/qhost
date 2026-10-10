"use client";
import { useEffect, useRef, useState } from "react";

/** Number that counts up to `value` once visible. */
export function Odometer({ value, decimals = 0, suffix = "", className = "" }: { value: number; decimals?: number; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(0);
  const started = useRef(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || started.current) return;
      started.current = true; io.disconnect();
      const t0 = performance.now(); const dur = 1100;
      const tick = (now: number) => {
        const t = Math.min(1, (now - t0) / dur); const k = 1 - Math.pow(1 - t, 3);
        setV(value * k); if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el); return () => io.disconnect();
  }, [value]);
  useEffect(() => { if (started.current) setV(value); }, [value]);
  return <span ref={ref} className={`odo ${className}`}>{v.toLocaleString("en-US", { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}{suffix}</span>;
}
