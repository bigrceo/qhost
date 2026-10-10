"use client";
import { useEffect, useMemo, useState } from "react";

export type ChipState = "idle" | "recorded" | "qday" | "vault";

/** The 5×5 qubit die. Hover lights qubits; `state` recolours it for the scroll story. */
export function QubitChip({ state = "idle", interactive = true, size }: { state?: ChipState; interactive?: boolean; size?: number }) {
  const [hot, setHot] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 900);
    return () => clearInterval(id);
  }, []);
  // a slow, deterministic twinkle so nothing heavy runs
  const lit = useMemo(() => {
    const s = new Set<number>();
    for (let i = 0; i < 25; i++) if (((i * 7 + tick * 3) % 11) < 3) s.add(i);
    return s;
  }, [tick]);
  const cls = state === "recorded" ? "amber" : state === "qday" ? "red" : state === "vault" ? "hot" : "on";
  const pins = Array.from({ length: 11 });
  return (
    <div className="chip-board" style={size ? { width: size } : undefined} onMouseLeave={() => setHot(null)}>
      <div className="pins" aria-hidden>
        {pins.map((_, i) => {
          const p = 13 + i * 7.4;
          const col = state === "recorded" ? "#fc6" : state === "qday" ? "#ff5a5f" : state === "vault" ? "#b9c8ff" : undefined;
          const style = col && i % 2 === 0 ? { background: col } : undefined;
          return [
            <span key={`t${i}`} className="pin" style={{ left: `${p}%`, top: "4%", width: "2.6%", height: "7%", ...style }} />,
            <span key={`b${i}`} className="pin" style={{ left: `${p}%`, bottom: "4%", width: "2.6%", height: "7%", ...style }} />,
            <span key={`l${i}`} className="pin" style={{ top: `${p}%`, left: "4%", height: "2.6%", width: "7%", ...style }} />,
            <span key={`r${i}`} className="pin" style={{ top: `${p}%`, right: "4%", height: "2.6%", width: "7%", ...style }} />,
          ];
        })}
      </div>
      <div className="die" />
      <div className="mark" />
      <div className="qgrid">
        {Array.from({ length: 25 }).map((_, i) => {
          const near = hot !== null && (Math.abs((hot % 5) - (i % 5)) + Math.abs(Math.floor(hot / 5) - Math.floor(i / 5))) <= 1;
          const on = lit.has(i) || near;
          return (
            <div
              key={i}
              className={`qubit ${near ? "hot" : on ? cls : ""}`}
              onMouseEnter={interactive ? () => setHot(i) : undefined}
            >
              <i />
            </div>
          );
        })}
      </div>
    </div>
  );
}
