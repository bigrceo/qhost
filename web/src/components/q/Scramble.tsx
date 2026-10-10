"use client";
import { useEffect, useRef, useState } from "react";

const GLYPHS = "▖▗▘▝▚▞░▒▓█<>=+*%$#@/\\|01";

/** Headline that resolves from block glyphs into text once, when it enters the viewport. */
export function Scramble({ text, as: Tag = "span", className = "", delay = 0 }: { text: string; as?: "span" | "h1" | "h2" | "h3"; className?: string; delay?: number }) {
  const ref = useRef<HTMLElement | null>(null);
  const [out, setOut] = useState(text);
  const done = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || done.current) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || done.current) return;
      done.current = true;
      io.disconnect();
      const start = performance.now() + delay;
      const dur = 700 + text.length * 14;
      let raf = 0;
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / dur));
        const n = Math.floor(t * text.length);
        let s = "";
        for (let i = 0; i < text.length; i++) {
          const c = text[i];
          if (c === " " || c === "\n" || i < n) s += c;
          else s += GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        setOut(s);
        if (t < 1) raf = requestAnimationFrame(tick);
        else setOut(text);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [text, delay]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const T = Tag as any;
  return <T ref={ref} className={`scr ${className}`} style={{ whiteSpace: "pre-line" }}>{out}</T>;
}
