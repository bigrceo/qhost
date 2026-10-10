/**
 * Le reçu : ce qu'un holder a gagné, dit honnêtement.
 *
 * ⚠ Pourquoi on n'affiche PAS d'onces ni de grammes.
 * GLD est un token émis par un tiers qui SUIT le cours d'un ETF sur l'or. Une
 * part de cet ETF n'est pas une once, le ratio dérive avec les frais du fonds,
 * et rien on-chain ne le donne. Écrire « vous avez gagné 0,031 oz d'or »
 * transformerait un suivi de cours en créance sur du métal — ce que Karat n'est
 * pas et ne peut pas honorer. On affiche donc la quantité de l'actif et sa
 * contre-valeur, et on nomme l'actif pour ce qu'il est.
 */
import { pairAsset } from "./pairAssets";

/** Formate un montant brut d'actif de paire, avec assez de décimales pour être vrai. */
export function formatAssetAmount(raw: bigint, decimals: number): string {
  if (raw === 0n) return "0";
  const negative = raw < 0n;
  const v = negative ? -raw : raw;
  const base = 10n ** BigInt(decimals);
  const whole = v / base;
  const frac = v % base;

  // Assez de décimales pour qu'un tout petit montant ne s'affiche pas comme zéro :
  // au démarrage les gains SONT minuscules, et les arrondir à zéro serait mentir
  // dans l'autre sens.
  let digits = whole > 0n ? 4 : 8;
  if (whole === 0n && frac > 0n) {
    const s = frac.toString().padStart(decimals, "0");
    let lead = 0;
    while (lead < s.length && s[lead] === "0") lead++;
    digits = Math.min(decimals, lead + 4);
  }
  const fracStr = frac.toString().padStart(decimals, "0").slice(0, digits).replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole.toLocaleString("en-US")}${fracStr ? "." + fracStr : ""}`;
}

export function toNumber(raw: bigint, decimals: number): number {
  return Number(raw) / 10 ** decimals;
}

/** La contre-valeur en dollars, au prix relevé par le dernier scan. */
export function assetUsd(raw: bigint, assetAddress: string): number | null {
  const a = pairAsset(assetAddress);
  if (!a) return null;
  return toNumber(raw, a.decimals) * a.priceUsd;
}

export function usd(n: number): string {
  if (n === 0) return "$0.00";
  if (Math.abs(n) < 0.01) return `$${n.toFixed(6).replace(/0+$/, "")}`;
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function compactUsd(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return usd(n);
}

/**
 * La phrase du reçu. Pas de projection, pas de rendement, pas d'estimation :
 * uniquement ce qui a déjà été gagné, tel que la chaîne le dit.
 */
export function rewardLine(raw: bigint, assetAddress: string): { amount: string; symbol: string; value: string } {
  const a = pairAsset(assetAddress);
  const decimals = a?.decimals ?? 18;
  const value = assetUsd(raw, assetAddress);
  return {
    amount: formatAssetAmount(raw, decimals),
    symbol: a?.symbol ?? "",
    value: value === null ? "" : usd(value),
  };
}

/** Ce qu'un actif de paire est, en une phrase, pour la placer partout. */
export function assetDisclaimer(symbol: string): string {
  const kind = symbol === "GLD" ? "gold" : symbol === "USO" ? "oil" : symbol === "SLV" ? "silver" : null;
  if (kind) {
    return `${symbol} is a token issued by a third party that tracks the price of a ${kind} ETF. Holding it is not holding ${kind}.`;
  }
  return `${symbol} is a token issued by a third party that tracks the price of ${symbol} stock. Holding it is not holding the share.`;
}
