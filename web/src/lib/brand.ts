/**
 * POINT UNIQUE DE MARQUE.
 * Tout le site lit ici : nom, domaine, accroche, réseaux.
 */
export const BRAND = {
  name: "qOMPUTE",
  shortName: "qOMPUTE",
  ticker: "QOMPUTE",
  domain: process.env.NEXT_PUBLIC_DOMAIN ?? "qompute.online",
  tagline: "the first quantum-resistant launchpad.",
  description:
    "Every coin launches with a dev vault locked by hash-based signatures and a post-quantum identity on chain. Holders arm an auto-bunker that fires the moment the canary dies.",

  social: {
    x: "https://x.com/qOMPUTEx",
  },
} as const;
