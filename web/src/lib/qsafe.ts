/**
 * q-safe score, 0–100: fees swept into the dev vault (40), an open dev vault (35),
 * and the share of top holders with their own vault (25).
 */
export type QSafeInputs = { vaultOpen: boolean; feesVaultedEth: number; feesClaimedEth: number; holdersVaultedShare: number };

export function qsafe(i: QSafeInputs) {
  const vault = i.vaultOpen ? 35 : 0;
  const total = i.feesVaultedEth + i.feesClaimedEth;
  const fees = total > 0 ? Math.round(40 * Math.min(1, i.feesVaultedEth / total)) : 0;
  const holders = Math.round(25 * Math.min(1, Math.max(0, i.holdersVaultedShare)));
  return { total: vault + fees + holders, vault, fees, holders };
}
