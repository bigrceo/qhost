/**
 * Les 59 actifs échangeables : les 57 de Swapy, plus SLV et USO.
 * Adresses vérifiées sur Robinhood Chain (chainId 4663) — registre officiel
 * docs.robinhood.com/chain/contracts, recoupé on-chain (symbol/name/decimals
 * lus par eth_call le 22 septembre 2026, bloc 69 769 826).
 *
 * "commodity" : les Stock Tokens Robinhood qui suivent un ETF de matière
 * première (GLD or, SLV argent, USO pétrole). Ce sont les seuls actifs de
 * cashback. Ils restent des ETF tokenisés : aucune livraison physique.
 */

export type TokenKind = "crypto" | "stable" | "stock" | "etf" | "commodity";

export type Token = {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  kind: TokenKind;
};

export const NATIVE_ADDRESS = "0x0000000000000000000000000000000000000000";

export const TOKENS: Token[] = [
  { address: NATIVE_ADDRESS, symbol: "ETH", name: "Ether", decimals: 18, kind: "crypto" },
  { address: "0xaF3D76f1834A1d425780943C99Ea8A608f8a93f9", symbol: "AAPL", name: "Apple", decimals: 18, kind: "stock" },
  { address: "0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC", symbol: "NVDA", name: "NVIDIA", decimals: 18, kind: "stock" },
  { address: "0x322F0929c4625eD5bAd873c95208D54E1c003b2d", symbol: "TSLA", name: "Tesla", decimals: 18, kind: "stock" },
  { address: "0xe93237C50D904957Cf27E7B1133b510C669c2e74", symbol: "MSFT", name: "Microsoft", decimals: 18, kind: "stock" },
  { address: "0x2e0847E8910a9732eB3fb1bb4b70a580ADAD4FE3", symbol: "GOOGL", name: "Alphabet", decimals: 18, kind: "stock" },
  { address: "0x12f190a9F9d7D37a250758b26824B97CE941bF54", symbol: "AMZN", name: "Amazon", decimals: 18, kind: "stock" },
  { address: "0xc0D6457C16Cc70d6790Dd43521C899C87ce02f35", symbol: "META", name: "Meta Platforms", decimals: 18, kind: "stock" },
  { address: "0x6330D8C3178a418788dF01a47479c0ce7CCF450b", symbol: "COIN", name: "Coinbase", decimals: 18, kind: "stock" },
  { address: "0xE0444EF8BF4eD74f74FD73686e2ddF4C1c5591E8", symbol: "NFLX", name: "Netflix", decimals: 18, kind: "stock" },
  { address: "0x36046893810a7E7fCE501229d57dc3FC8c8716d0", symbol: "AMAT", name: "Applied Materials", decimals: 18, kind: "stock" },
  { address: "0x86923f96303D656E4aa86D9d42D1e57ad2023fdC", symbol: "AMD", name: "AMD", decimals: 18, kind: "stock" },
  { address: "0x28bABD556b60E53663B8615036479a29c2CDd1Bf", symbol: "ANET", name: "Arista Networks", decimals: 18, kind: "stock" },
  { address: "0x1AF6446f07eb1d97c546AFC8c9544cBDF3AD5137", symbol: "ASTS", name: "AST SpaceMobile", decimals: 18, kind: "stock" },
  { address: "0x156E175DD063a8cE274C50654eF40e0032b3fbcF", symbol: "AVGO", name: "Broadcom", decimals: 18, kind: "stock" },
  { address: "0x4D21483a44Bf67a86b77E3dA301411880797D452", symbol: "BA", name: "Boeing", decimals: 18, kind: "stock" },
  { address: "0x9651342CeA770aE9a2969Ba2A52611523146aef9", symbol: "CCL", name: "Carnival Corporation", decimals: 18, kind: "stock" },
  { address: "0xd95B44124e475743a7589e68F3D74008A5536D44", symbol: "CRM", name: "Salesforce", decimals: 18, kind: "stock" },
  { address: "0xea72Ecca2d0f6bFA1394DBBCff85b52CD4233931", symbol: "CRWD", name: "CrowdStrike", decimals: 18, kind: "stock" },
  { address: "0xF543967EEBB6f1917992eF0E68De63ab07a5a0dA", symbol: "CSCO", name: "Cisco Systems", decimals: 18, kind: "stock" },
  { address: "0x941AE714EC6D8130c7B75d67160Ca08f1e7d11Dd", symbol: "DELL", name: "Dell", decimals: 18, kind: "stock" },
  { address: "0x25C288E6D899b9BC30160965aD9644c67e73bE0C", symbol: "F", name: "Ford Motor", decimals: 18, kind: "stock" },
  { address: "0x63b814DDBd6BF339f25Fed8c36158a008D5B373e", symbol: "GE", name: "General Electric", decimals: 18, kind: "stock" },
  { address: "0x980dcf6766FA79f5Cf0c4AAdb3ab477ff15a9619", symbol: "IBM", name: "IBM", decimals: 18, kind: "stock" },
  { address: "0xc72b96e0E48ecd4DC75E1e45396e26300BC39681", symbol: "INTC", name: "Intel", decimals: 18, kind: "stock" },
  { address: "0x03DfbBE0AC4E7bCDaFd08eD41A400326B77D8c80", symbol: "JNJ", name: "Johnson & Johnson", decimals: 18, kind: "stock" },
  { address: "0x8005d266423c7ea827372c9c864491e5786600ea", symbol: "LLY", name: "Eli Lilly", decimals: 18, kind: "stock" },
  { address: "0x329fcACEb9AD6F9580DD5F643fed0646900D043c", symbol: "LMT", name: "Lockheed Martin", decimals: 18, kind: "stock" },
  { address: "0x57b0030166DB0C31690d1A5aA167e2e26e2C29a4", symbol: "LRCX", name: "Lam Research", decimals: 18, kind: "stock" },
  { address: "0x62fd0668e10D8B72339BE2DCF7643001688ff13B", symbol: "MRVL", name: "Marvell Technology", decimals: 18, kind: "stock" },
  { address: "0xfF080c8ce2E5feadaCa0Da81314Ae59D232d4afD", symbol: "MU", name: "Micron Technology", decimals: 18, kind: "stock" },
  { address: "0x0C3260aF4B8f13a69c4c2dFb84fD667890CDFa14", symbol: "NOW", name: "ServiceNow", decimals: 18, kind: "stock" },
  { address: "0xb0992820E760d836549ba69BC7598b4af75dEE03", symbol: "ORCL", name: "Oracle", decimals: 18, kind: "stock" },
  { address: "0xB039597eD45CBa7B6E2fb9E8BE51802969CEe5Be", symbol: "PANW", name: "Palo Alto Networks", decimals: 18, kind: "stock" },
  { address: "0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A", symbol: "PLTR", name: "Palantir", decimals: 18, kind: "stock" },
  { address: "0x0f17206447090e464C277571124dD2688E48AEA9", symbol: "QCOM", name: "Qualcomm", decimals: 18, kind: "stock" },
  { address: "0x3b14C39E89D60D627b42a1A4CA45b5bb45Fc12e2", symbol: "RKLB", name: "Rocket Lab", decimals: 18, kind: "stock" },
  { address: "0xF53F66751B1Eff985311b693531E3290F600c410", symbol: "SHOP", name: "Shopify", decimals: 18, kind: "stock" },
  { address: "0xc01aA1fECeC0605b13bc84874ff7256C0f5F562a", symbol: "SMCI", name: "Super Micro Computer", decimals: 18, kind: "stock" },
  { address: "0xB90A19fF0Af67f7779afF50A882A9CfF42446400", symbol: "SNDK", name: "Sandisk", decimals: 18, kind: "stock" },
  { address: "0xBa0CAB75495255d0cB58E22B648bFED4ECD1F47E", symbol: "SNOW", name: "Snowflake", decimals: 18, kind: "stock" },
  { address: "0x58FfE4a942d3885bAa22D7520691F611EF09e7AA", symbol: "TSM", name: "Taiwan Semiconductor", decimals: 18, kind: "stock" },
  { address: "0xcF364ea52787e289De6F32077834056E3E70D6A8", symbol: "UNH", name: "UnitedHealth", decimals: 18, kind: "stock" },
  { address: "0xf23250dac154D05Bb671CB0d0eBEf3c635c79CE2", symbol: "UPS", name: "UPS", decimals: 18, kind: "stock" },
  { address: "0xF52597345A8Edf418bc4071b4a35112472277D3e", symbol: "WDC", name: "Western Digital", decimals: 18, kind: "stock" },
  { address: "0xf9B46d3D1B22199D4D1025a9cEDB540A33F1a2d5", symbol: "XOM", name: "ExxonMobil", decimals: 18, kind: "stock" },
  { address: "0xC9a981FEE1F9DEc688bb123ccDeCc63D0deBFC4e", symbol: "GLD", name: "SPDR Gold Trust", decimals: 18, kind: "commodity" },
  { address: "0x411eFb0E7f985935DAec3D4C3ebaEa0d0AD7D89f", symbol: "SLV", name: "iShares Silver Trust", decimals: 18, kind: "commodity" },
  { address: "0xa30FA36Db767ad9eD3f7a60fC79526fB4d56D344", symbol: "USO", name: "United States Oil Fund", decimals: 18, kind: "commodity" },
  { address: "0xD5f3879160bc7c32ebb4dC785F8a4F505888de68", symbol: "QQQ", name: "Invesco QQQ", decimals: 18, kind: "etf" },
  { address: "0x072f979c2CAc8e1391B0162a87Fee094bF8744a0", symbol: "SMH", name: "VanEck Semiconductor ETF", decimals: 18, kind: "etf" },
  { address: "0x117cc2133c37B721F49dE2A7a74833232B3B4C0C", symbol: "SPY", name: "SPDR S&P 500 ETF", decimals: 18, kind: "etf" },
  { address: "0x0594134DF3f171a354D9C85eBD65b7A6148F6D09", symbol: "VTI", name: "Vanguard Total Stock Market ETF", decimals: 18, kind: "etf" },
  { address: "0x15Cd20759CE7F3285c29A319dE2D1A2e098c6f43", symbol: "XLK", name: "Technology Select Sector SPDR", decimals: 18, kind: "etf" },
  { address: "0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73", symbol: "WETH", name: "Wrapped Ether", decimals: 18, kind: "crypto" },
  { address: "0x80e0e24718dbFcad49ECAA6F1e6C89A190586cA8", symbol: "USDC", name: "USD Coin", decimals: 6, kind: "stable" },
  { address: "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168", symbol: "USDG", name: "Global Dollar", decimals: 6, kind: "stable" },
  { address: "0xE246BC49b0598d7Cd9f0eAD48B885034f1254380", symbol: "USDT", name: "Tether USD", decimals: 6, kind: "stable" },
  { address: "0xCEC185eB182c47d1bA1EFc84e6959e18cd620Be4", symbol: "cbBTC", name: "Coinbase Wrapped BTC", decimals: 8, kind: "crypto" },
];

export const CRYPTO = TOKENS.filter((t) => t.kind === "crypto" || t.kind === "stable");
/** Les trois commodités tokenisées — les seuls actifs de cashback. */
export const COMMODITIES = TOKENS.filter((t) => t.kind === "commodity");
export const STOCKS = TOKENS.filter((t) => t.kind === "stock");
export const ETFS = TOKENS.filter((t) => t.kind === "etf");
/** Actions et ETF tokenisés : toujours achetables en sortie de swap. */
export const EQUITIES = TOKENS.filter((t) => t.kind === "stock" || t.kind === "etf");
/** Tout ce qui est un Stock Token Robinhood : commodités, actions, ETF. */
export const TOKENIZED = TOKENS.filter(
  (t) => t.kind === "commodity" || t.kind === "stock" || t.kind === "etf",
);

/**
 * Les actifs de cashback, dans l'ordre d'affichage. GLD par défaut.
 * Or, argent, pétrole. Pas de cuivre : aucun token officiel fiable n'existe
 * pour lui — le cuivre reste, au mieux, un élément de marque.
 */
export const FEATURED = ["GLD", "SLV", "USO"] as const;
export const DEFAULT_CASHBACK = "GLD";
export const CASHBACK_ASSETS = COMMODITIES;

export const bySymbol = (s: string) => TOKENS.find((t) => t.symbol === s);

export const isNative = (address: string) =>
  address.toLowerCase() === NATIVE_ADDRESS;

/**
 * Ce qu'on accepte en entrée d'un swap, aujourd'hui.
 *
 * Seul l'ETH natif passe : les entrées ERC-20 tirent les fonds via Permit2, et
 * ce chemin revert sur l'Universal Router de cette chaîne — vérifié en
 * simulation sur WETH, USDG et USDC, avec toutes les variantes d'encodage.
 * Tant que ce n'est pas résolu, les proposer mènerait à une impasse.
 *
 * Les sorties, elles, ne sont pas limitées : on peut acheter n'importe lequel
 * des 59 actifs.
 */
export const SWAPPABLE_IN = TOKENS.filter((t) => isNative(t.address));
