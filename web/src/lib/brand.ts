/**
 * POINT UNIQUE DE MARQUE.
 * Tout le site lit ici : nom, domaine, accroche, réseaux.
 */
export const BRAND = {
  name: "qHOST",
  shortName: "qHOST",
  ticker: "QHOST",
  domain: process.env.NEXT_PUBLIC_DOMAIN ?? "qhost.world",
  tagline: "the first quantum-resistant launchpad.",
  description:
    "Every coin launches with a dev vault locked by hash-based signatures and a post-quantum identity on chain. Holders arm an auto-bunker that fires the moment the canary dies.",

  /** $QHOST on Robinhood Chain. */
  ca: "0x449d057b556dd73335ab99b390b574e579da8b7e",
  /** $QHOST on Solana. Empty until the Solana token exists: the site shows nothing for Solana before that. */
  caSol: (process.env.NEXT_PUBLIC_SOL_CA ?? "").trim(),
  social: {
    x: "https://x.com/qhostworld",
  },
} as const;
