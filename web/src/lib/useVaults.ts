"use client";
import { useEffect, useState } from "react";

/** Aggregate vault stats; filled from /api/vaults once the vault contract is deployed. */
export type VaultStats = { vaults: number; eth: number; armed: number; configured: boolean };

export function useVaultStats(): VaultStats {
  const [s, setS] = useState<VaultStats>({ vaults: 0, eth: 0, armed: 0, configured: false });
  useEffect(() => {
    let on = true;
    const load = () => fetch("/api/vaults").then((r) => r.json()).then((j) => on && setS(j)).catch(() => {});
    load();
    const id = setInterval(load, 45_000);
    return () => { on = false; clearInterval(id); };
  }, []);
  return s;
}
