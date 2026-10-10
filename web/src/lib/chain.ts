/**
 * Configuration on-chain. Toutes ces valeurs sont vérifiables publiquement sur
 * l'explorer ; les adresses Karat viennent du déploiement.
 */

export const CHAIN = {
  id: 4663,
  name: "Robinhood Chain",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrl: "https://rpc.mainnet.chain.robinhood.com",
  explorer: "https://robinhoodchain.blockscout.com",
} as const;

/** Uniswap v4 et les utilitaires canoniques, tels que déployés sur 4663. */
export const V4 = {
  poolManager: "0x8366a39CC670B4001A1121B8F6A443A643e40951",
  universalRouter: "0x204FAca1764B154221e35c0d20aBb3c525710498",
  permit2: "0x000000000022D473030F116dDEE9F6B43aC78BA3",
} as const;

/**
 * Le déploiement Karat. Sur un fork local ces adresses viennent de
 * `deploy/fork-addresses.json` ; en production, de l'environnement.
 */
export const KARAT = {
  launchpad: (process.env.NEXT_PUBLIC_LAUNCHPAD ?? "").toLowerCase(),
  lens: (process.env.NEXT_PUBLIC_LENS ?? "").toLowerCase(),
  router: (process.env.NEXT_PUBLIC_ROUTER ?? "").toLowerCase(),
  hook: (process.env.NEXT_PUBLIC_HOOK ?? "").toLowerCase(),
  compounder: (process.env.NEXT_PUBLIC_COMPOUNDER ?? "").toLowerCase(),
} as const;

/** true quand le front n'a pas d'adresses : il le dit au lieu d'inventer. */
export const UNCONFIGURED = !KARAT.launchpad || !KARAT.lens;

/**
 * Les paramètres économiques, en centièmes de point de base (1_000_000 = 100 %).
 * Ils sont la copie exacte de `src/KaratConfig.sol` ; le lens les confirme
 * pool par pool, le front ne les invente jamais.
 */
export const ECONOMICS = {
  pips: 1_000_000,
  minFeePips: 10_000, // 1 %
  maxFeePips: 30_000, // 3 %
  holderSharePips: 700_000, // 70 % des fees, moins la part créateur
  maxCreatorSharePips: 150_000, // 15 %
  launchTaxPips: 500_000, // 50 % à la seconde zéro
  launchTaxWindow: 60, // secondes
  guardWindow: 300, // secondes
  /** 1 % de la supply : plafond par achat pendant la garde, et sur le premier buy. */
  maxBuyTokens: 10_000_000n * 10n ** 18n,
  totalSupply: 1_000_000_000n * 10n ** 18n,
  openingFdvUsd: 5_000,
  /** Ce qu'une courbe absorbe de l'actif de paire entre l'ouverture et le cap. */
  curveAbsorbsUsd: 9_600,
} as const;

export const explorerAddress = (a: string) => `${CHAIN.explorer}/address/${a}`;
export const explorerTx = (h: string) => `${CHAIN.explorer}/tx/${h}`;
export const explorerToken = (a: string) => `${CHAIN.explorer}/token/${a}`;
