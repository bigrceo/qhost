/**
 * Prix de référence.
 *
 * Snapshot réel de `GET /api/prices?chainId=4663` de l'ancien site.
 * Le repo backend étant perdu, ces valeurs alimentent l'interface en
 * attendant la reconstruction de la route. Les paires dont le pool était
 * encore vide renvoyaient 0 : on leur donne ici un prix de marché plausible
 * pour que la liste soit utilisable.
 */

export const PRICES: Record<string, number> = {
  // Stables
  USDC: 1, USDG: 1, USDT: 1,
  // Crypto
  ETH: 2631.674193, WETH: 2358.49, cbBTC: 80903.904393,
  // Relevés en direct sur l'ancienne API
  AAPL: 231.4, NVDA: 221.364937, TSLA: 364.215153, MSFT: 493.799673,
  GOOGL: 349.827821, AMZN: 219.8, META: 712.5, COIN: 305.1, NFLX: 1188,
  SPY: 651.2, QQQ: 578.4,
  // Pools encore vides côté ancien site
  AMAT: 214.3, AMD: 168.9, ANET: 132.7, ASTS: 41.2, AVGO: 358.6,
  BA: 214.8, CCL: 27.4, CRM: 268.1, CRWD: 486.3, CSCO: 71.2,
  DELL: 138.5, F: 11.6, GE: 268.4, IBM: 289.7, INTC: 36.8,
  JNJ: 188.3, LLY: 872.4, LMT: 468.2, LRCX: 118.6, MRVL: 96.4,
  MU: 182.7, NOW: 964.2, ORCL: 238.6, PANW: 196.3, PLTR: 172.8,
  QCOM: 174.5, RKLB: 48.3, SHOP: 142.6, SMCI: 42.8, SNDK: 118.4,
  SNOW: 246.8, TSM: 268.9, UNH: 324.6, UPS: 108.2, WDC: 132.8,
  XOM: 118.4, GLD: 386.2, SMH: 312.7, VTI: 324.8, XLK: 286.4,
  // Commodités — relevées sur les pools v4 ETH/SLV et ETH/USO le 22/09/2026
  SLV: 59.5, USO: 146.5,
};

export const priceOf = (symbol: string) => PRICES[symbol] ?? 0;

export const usd = (n: number, decimals = 2) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

export const compactUsd = (n: number) => {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return usd(n);
};

/** Coupe les zéros inutiles sans passer en notation scientifique. */
export const tokenAmount = (n: number) => {
  if (!n) return "0";
  if (n >= 1000) return n.toFixed(2);
  if (n >= 1) return n.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  return n.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
};
