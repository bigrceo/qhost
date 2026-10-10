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

  social: {
    x: "https://x.com/qHOSTx",
  },
} as const;
