"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { COPY } from "@/lib/content";

export type LogItem = { t: number; kind: "NEWS" | "ALRT" | "VAULT" | "LAUNCH" | "SWEEP"; text: string; source?: string; url?: string; delta?: number };

const ago = (t: number) => {
  const s = Math.max(1, Math.floor((Date.now() - t) / 1000));
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
};

export function LogView({ items, max = 420 }: { items: LogItem[]; max?: number }) {
  return (
    <div className="panel log">
      <div className="bar"><i /><i /><i /><span style={{ marginLeft: 8 }}>watchtower.log</span></div>
      <div className="body" style={{ maxHeight: max }}>
        {items.length === 0 && <div className="ln"><span className="t">–</span><span className="k">WAIT</span><span>reading the wire…</span></div>}
        {items.map((it, i) => (
          <div className="ln" key={i}>
            <span className="t">{ago(it.t)}</span>
            <span className={`k ${it.kind === "ALRT" ? "alrt" : it.kind === "VAULT" || it.kind === "SWEEP" ? "vault" : it.kind === "LAUNCH" ? "launch" : ""}`}>{it.kind}</span>
            <span>
              {it.text}
              {typeof it.delta === "number" && it.delta !== 0 && <span className="d">clock {it.delta > 0 ? "+" : ""}{it.delta}d</span>}
              {it.url && <a href={it.url} target="_blank" rel="noreferrer">{it.source ?? "source"} ↗</a>}
            </span>
          </div>
        ))}
        <span className="cur" />
      </div>
    </div>
  );
}

export function Watchtower() {
  const [items, setItems] = useState<LogItem[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () => fetch("/api/watchtower").then((r) => r.json()).then((j) => alive && setItems(j.items ?? [])).catch(() => {});
    load();
    const id = setInterval(load, 60_000);
    return () => { alive = false; clearInterval(id); };
  }, []);
  return (
    <section className="sec" id="watchtower">
      <div className="wrap" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1.3fr)", gap: 40, alignItems: "start" }}>
        <div>
          <h2 className="h-l">{COPY.watchtower.h}</h2>
          <p className="lede" style={{ marginTop: 20 }}>{COPY.watchtower.p}</p>
          <Link href="/scan" className="btn pri" style={{ marginTop: 20 }}>{COPY.watchtower.cta} ⌕</Link>
        </div>
        <LogView items={items} />
      </div>
    </section>
  );
}
