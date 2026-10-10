"use client";
import { useEffect, useState } from "react";
import type { Market } from "./useMarkets";
import { qsafe } from "./qsafe";

type S = ReturnType<typeof qsafe>;
const cache = new Map<string, S>();

/** Per-coin q-safe score, read from /api/qsafe/[token] (identity + vault state on chain). */
export function useQSafe(m: Market): S {
  const [s, setS] = useState<S>(() => cache.get(m.token) ?? { total: 0, vault: 0, fees: 0, holders: 0 });
  useEffect(() => {
    if (cache.has(m.token)) return;
    fetch(`/api/qsafe/${m.token}`).then((r) => r.json()).then((j) => { cache.set(m.token, j); setS(j); }).catch(() => {});
  }, [m.token]);
  return s;
}
