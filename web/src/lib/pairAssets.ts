/**
 * Les actifs de paire, tels que `scripts/scan-pool-depth.mjs` les a mesurés.
 *
 * Ce fichier n'est pas une liste d'intentions : chaque prix et chaque
 * profondeur vient d'une lecture des pools Uniswap v4 de la chaîne, à la date
 * indiquée par `scannedAt`. La profondeur est une estimation au premier ordre
 * qui SURESTIME quand la liquidité s'amincit à côté du tick courant — elle sert
 * à classer et à prévenir, pas à coter. Relancer le scan la rafraîchit.
 */
import data from "./pair-assets.json";
import { ECONOMICS } from "./chain";

export type PairAsset = {
  symbol: string;
  address: string;
  decimals: number;
  priceUsd: number;
  depth1pctUsd: number;
  /** true quand une route ETH directe existe : deux sauts au lieu de trois. */
  ethRouted: boolean;
  /** true quand la profondeur est inférieure à ce qu'une courbe absorbe. */
  thin: boolean;
  openingQuote: string;
};

export const PAIR_ASSETS: PairAsset[] = data.assets as PairAsset[];
export const SCANNED_AT = data.scannedAt;
export const ETH_USD = data.ethUsd;

const BY_ADDRESS = new Map(PAIR_ASSETS.map((a) => [a.address.toLowerCase(), a]));

export const pairAsset = (address?: string) =>
  address ? BY_ADDRESS.get(address.toLowerCase()) : undefined;

/** L'or d'abord : c'est le défaut du produit, et il parle à tout le monde. */
export const ORDERED = [...PAIR_ASSETS].sort((a, b) => {
  if (a.symbol === "GLD") return -1;
  if (b.symbol === "GLD") return 1;
  return b.depth1pctUsd - a.depth1pctUsd;
});

/**
 * L'avertissement à afficher à côté d'un actif au moment de lancer. Monter une
 * courbe jusqu'au cap absorbe environ `curveAbsorbsUsd` de l'actif ; quand sa
 * profondeur à 1 % est en dessous, un seul launch déplace son prix, et
 * l'acheteur le paiera en slippage.
 */
export function depthWarning(a: PairAsset): string | null {
  if (!a.thin) return null;
  const ratio = ECONOMICS.curveAbsorbsUsd / Math.max(a.depth1pctUsd, 1);
  return `Thin market. ${a.symbol} holds about $${a.depth1pctUsd.toLocaleString("en-US")} of depth at 1%, and a token reaching the top of its curve absorbs roughly $${ECONOMICS.curveAbsorbsUsd.toLocaleString("en-US")} of it, ${ratio.toFixed(1)}x that depth. Expect the price of ${a.symbol} itself to move while your token climbs.`;
}
