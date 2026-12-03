/**
 * POINT UNIQUE DE MARQUE.
 * Tout le site lit ici : nom, domaine, accroche, réseaux.
 */
export const BRAND = {
  name: "qHOST",
  shortName: "qHOST",
  ticker: "QHOST",
  domain: process.env.NEXT_PUBLIC_DOMAIN ?? "qhost.world",
  tagline: "quantum-resistant vaults on Elysium.",
  description:
    "Vaults for HYPE and ERC-20s that open with a Winternitz one-time signature over keccak-256. No elliptic-curve key behind the balance. Verified contracts on Elysium, launchpad on Robinhood Chain.",

  /** $QHOST on Robinhood Chain, created October 10, 2026. */
  ca: "0x449d057b556dd73335ab99b390b574e579da8b7e",
  /** $QHOST on Solana. Empty until the Solana token exists: the site shows nothing for Solana before that. */
  caSol: (process.env.NEXT_PUBLIC_SOL_CA ?? "").trim(),
  social: {
    x: "https://x.com/qhostworld",
    github: "https://github.com/bigrceo/qhost",
  },
} as const;
