/** La navigation du site. Une page ne peut pas exporter ça elle-même :
 *  l'app router n'accepte qu'un jeu fixe d'exports nommés dans un page.tsx. */
export const NAV = [
  { label: "Elysium", href: "/elysium" },
  { label: "Launch", href: "/launch" },
  { label: "Coins", href: "/coins" },
  { label: "Scan", href: "/scan" },
  { label: "Board", href: "/board" },
  { label: "Bunker", href: "/bunker" },
  { label: "Bounty", href: "/bounty" },
  { label: "Tech", href: "/tech" },
  { label: "Updates", href: "/updates" },
];
