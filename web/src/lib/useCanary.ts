"use client";
import { useEffect, useState } from "react";

type C = { configured: boolean; address?: string; alive: boolean; balance: string; nonce: number; checkedAt: number };

export function useCanary() {
  const [c, setC] = useState<C>({ configured: false, alive: true, balance: "0.000", nonce: 0, checkedAt: 0 });
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    let on = true;
    const load = () => fetch("/api/canary").then((r) => r.json()).then((j) => on && setC(j)).catch(() => {});
    load();
    const a = setInterval(load, 30_000);
    const b = setInterval(() => setNow(Date.now()), 1000);
    return () => { on = false; clearInterval(a); clearInterval(b); };
  }, []);
  const ago = c.checkedAt ? `${Math.max(1, Math.round((now - c.checkedAt) / 1000))}s ago` : "–";
  const balance = Number(c.balance || 0).toFixed(3);
  return { ...c, ago, balance };
}
