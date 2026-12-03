/** The public ship log. Newest first. Only things that are live on the site or on chain go here. */
export type Update = { day: string; tag: "site" | "chain" | "fix"; title: string; body: string; href?: string };

export const UPDATES: Update[] = [
  { day: "Dec 3", tag: "site", title: "Source code is public", body: "Contracts, tests, the in-browser signer and this site are on GitHub, with the history since October 10.", href: "https://github.com/bigrceo/qhost" },
  { day: "Dec 3", tag: "chain", title: "Vaults on Elysium", body: "QVault, QIdentity and QBunker are deployed and verified on Elysium, at the same addresses as on Robinhood Chain. One deposit and one withdrawal with a hash signature are on chain as proof.", href: "/#proof" },
  { day: "Dec 3", tag: "chain", title: "A canary that holds funds", body: "The Elysium canary is the bounty wallet: public key published, no private key ever chosen, 0.02 HYPE on it.", href: "/#canary" },
  { day: "Dec 3", tag: "site", title: "Every coin, chain by chain", body: "The homepage lists $QHOST on Elysium, Robinhood Chain and Solana with their addresses. Three separate tokens, no bridge.", href: "/#coin" },
  { day: "Dec 3", tag: "fix", title: "Corrected what the site said", body: "The Robinhood Chain canary was never funded and the watchtower is a keyword script, not an AI agent. The site now says so. Nothing shipped between Oct 16 and today.", href: "/tech#canary" },
  { day: "Oct 16", tag: "site", title: "Share links for every score", body: "Each scanned Solana wallet gets its own page, qhost.world/s/<address>. Paste it on X and the score card shows up in the post.", href: "/scan" },
  { day: "Oct 14", tag: "site", title: "The q-day leaderboard", body: "Scan a Solana wallet, add it to the board, and see where it ranks by exposure. Every entry is re-scanned by the server, not typed in.", href: "/board" },
  { day: "Oct 13", tag: "site", title: "Score card you can download", body: "Every scan now gives you an image of your score, ready to post.", href: "/scan" },
  { day: "Oct 13", tag: "site", title: "Solana wallet scanner", body: "Paste any Solana address and see how exposed it is on q-day. No wallet connection, no signature.", href: "/scan" },
  { day: "Oct 12", tag: "site", title: "The quantum bounty", body: "A wallet whose public key is the hash of a sentence, so nobody ever had its private key. Derive it and the ETH is yours. Anyone can add to the pot.", href: "/bounty" },
  { day: "Oct 12", tag: "site", title: "Public ship log", body: "This page. Every change that goes live gets a line here, newest first.", href: "/updates" },
  { day: "Oct 12", tag: "site", title: "Holders and trades on every coin page", body: "The full holder list and trade history of each coin, rebuilt from the coin's own logs in your browser.", href: "/coins" },
  { day: "Oct 12", tag: "fix", title: "Connect works on mobile", body: "Without a browser wallet the connect buttons did nothing. The site now opens inside MetaMask, Coinbase, Trust or OKX, or copies the link." },
  { day: "Oct 12", tag: "fix", title: "Removed a wallet option that never worked", body: "The WalletConnect entry was dead. It is gone until it is real." },
  { day: "Oct 11", tag: "site", title: "Live burn counter", body: "The homepage reads the $QHOST balance of the dead address straight from the chain.", href: "/" },
  { day: "Oct 11", tag: "site", title: "King of the hill", body: "The biggest coin on qHOST by market cap sits at the top of the homepage.", href: "/" },
  { day: "Oct 11", tag: "site", title: "q-safe score on every coin", body: "A score out of 100 for how much of a coin sits behind hash-based keys, with one tap to share.", href: "/coins" },
  { day: "Oct 11", tag: "site", title: "Public contract addresses", body: "The four qHOST contracts are listed on the Tech page.", href: "/tech#contracts" },
  { day: "Oct 11", tag: "chain", title: "Creator fee split and collect button", body: "A new launcher contract shares creator fees with the wallet that launches. Every coin page has a button that pays the fees out.", href: "/coins" },
  { day: "Oct 11", tag: "chain", title: "Vault, identity and bunker contracts deployed", body: "QVault, QIdentity and QBunker are live on Robinhood Chain.", href: "/tech#contracts" },
  { day: "Oct 11", tag: "chain", title: "One-signature launch", body: "Swap, pool creation and your first bag in a single transaction. The form is name, ticker, hold.", href: "/launch" },
  { day: "Oct 10", tag: "site", title: "Launch with ETH only", body: "The opening buy is swapped from ETH into the paired stock for you.", href: "/launch" },
  { day: "Oct 10", tag: "fix", title: "Launches work under traffic", body: "Storage and image uploads were rebuilt after launch-night traffic broke them." },
  { day: "Oct 10", tag: "site", title: "qHOST is live", body: "Launchpad, wallet scanner, watchtower and q-day clock on qhost.world.", href: "/" },
];
