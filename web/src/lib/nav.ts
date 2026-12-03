/** La navigation du site. Une page ne peut pas exporter ça elle-même :
 *  l'app router n'accepte qu'un jeu fixe d'exports nommés dans un page.tsx. */
export const NAV = [
  { label: "Vault", href: "/elysium" },
  { label: "Scan", href: "/scan" },
  { label: "Tech", href: "/tech" },
  { label: "Updates", href: "/updates" },
];
/** Pages that run on Robinhood Chain or around Solana: in the footer, labelled as such. */
export const NAV_MORE = [
  { label: "Launch (Robinhood Chain)", href: "/launch" },
  { label: "Coins", href: "/coins" },
  { label: "Bunker (Robinhood Chain)", href: "/bunker" },
  { label: "Board", href: "/board" },
  { label: "Bounty", href: "/bounty" },
];
