"use client";
import { useEffect, useState } from "react";

function Digit({ d }: { d: string }) {
  const [cur, setCur] = useState(d);
  const [prev, setPrev] = useState<string | null>(null);
  useEffect(() => {
    if (d === cur) return;
    setPrev(cur);
    setCur(d);
    const t = setTimeout(() => setPrev(null), 360);
    return () => clearTimeout(t);
  }, [d, cur]);
  return (
    <div className="flap" aria-hidden>
      {prev !== null && <span className="n out">{prev}</span>}
      <span className={`n ${prev !== null ? "" : ""}`}>{cur}</span>
    </div>
  );
}

function split(n: number, w: number) {
  return String(Math.max(0, n)).padStart(w, "0").split("");
}

/** Flip clock counting down to a target timestamp (ms). */
export function FlipClock({ target, compact = false }: { target: number; compact?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (now === null) return <div className={`clock ${compact ? "compact" : ""}`} style={{ minHeight: compact ? 60 : 130 }} />;
  let s = Math.max(0, Math.floor((target - now) / 1000));
  const yrs = Math.floor(s / (365.25 * 86400)); s -= Math.floor(yrs * 365.25 * 86400);
  const days = Math.floor(s / 86400); s -= days * 86400;
  const hrs = Math.floor(s / 3600); s -= hrs * 3600;
  const min = Math.floor(s / 60); s -= min * 60;
  const groups: [string, string[]][] = [
    ["yrs", split(yrs, 2)], ["days", split(days, 3)], ["hrs", split(hrs, 2)], ["min", split(min, 2)], ["sec", split(s, 2)],
  ];
  return (
    <div className={`clock ${compact ? "compact" : ""}`} role="timer" aria-label={`${yrs} years ${days} days ${hrs} hours until the q-day estimate`}>
      {groups.map(([u, ds]) => (
        <div className="grp" key={u}>
          <div className="digits">{ds.map((d, i) => <Digit d={d} key={i} />)}</div>
          <div className="unit">{u.toUpperCase()}</div>
        </div>
      ))}
    </div>
  );
}
