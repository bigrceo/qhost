/**
 * All site copy, ported from the Solana build to Robinhood Chain.
 * SOL → ETH, ed25519 → secp256k1, pump.fun → Karat pools against tokenized stocks.
 */
export const COPY = {
  hero: {
    h1: "quantum-resistant vaults on Elysium.",
    eyebrow: "go ghost before q-day.",
    lede: "HYPE and ERC-20s behind a Winternitz one-time signature over keccak-256. No elliptic-curve key stands behind the balance. On Robinhood Chain, every coin launched here starts with the same vault.",
    cta1: "Open a vault",
    cta2: "Scan your wallet",
    hint: "move your cursor over the qubits",
  },
  clock: {
    label: "time to q-day: a headline-driven estimate, not a forecast.",
  },
  stats: {
    coins: "coins launched",
    vaults: "vaults open",
    behind: "behind hash-based keys",
    behindNote: "Read from the vault contract on chain",
    scanned: "wallets scanned",
  },
  story: [
    {
      h: "every address\nis a public key.",
      p: "On Solana, your wallet's address is its ed25519 public key. It's on chain the moment you receive anything. Today that's fine: going from the public key back to the private key would take classical computers longer than the age of the universe.",
      state: "idle",
      tag: "public key: visible",
    },
    {
      h: "it's all being recorded.",
      p: "Every balance, every transfer, every key is stored forever on thousands of machines. Attackers don't have to break it today. They can harvest now and decrypt later.",
      state: "recorded",
      tag: "recorded",
    },
    {
      h: "then q-day.",
      p: "A big enough quantum computer runs Shor's algorithm and derives the private key from the public one. Every wallet that ever signed is open. That's all of them.",
      state: "qday",
      tag: "private key derived",
    },
    {
      h: "unless it's in a vault.",
      p: "A qHOST vault has no elliptic-curve key at all. What's inside only moves with a Winternitz signature, which rests on keccak-256 alone. Shor's algorithm doesn't apply to hashes.",
      state: "vault",
      tag: "winternitz vault",
    },
  ],
  spec: {
    h: "how it's quantum-resistant",
    more: "the full spec",
    tabs: [
      {
        k: "Vaults",
        h: "A balance behind a hash, not a curve.",
        p: "A vault is a contract balance keyed by the hash of a Winternitz public key. To move what it holds you reveal points along keccak-256 hash chains, set by the exact message you sign. There's no elliptic curve for Shor's algorithm to attack.",
        bullets: ["34 chains × 255 steps", "192-bit chain values, ~2^96 against Grover", "one key, one signature, rest rolls to a fresh vault"],
      },
      {
        k: "Identity",
        h: "A dev identity that outlives q-day.",
        p: "Every dev gets 32 one-time keys under a Merkle tree, the design behind XMSS. The root goes on chain in the launch. Each signed update uses the next key and carries its path to the root, checked with hashes only.",
        bullets: ["32 leaves, depth-5 Merkle tree", "root bound to the coin at launch", "anyone verifies an update with keccak alone"],
      },
      {
        k: "Canary",
        h: "The canary is alive.",
        p: "HYPE sits on Elysium at a wallet whose public key is published and whose private key was never chosen: the key comes from the hash of a sentence. If that HYPE ever moves, someone derived a private key from a public one, and anyone can fire every armed bunker.",
        bullets: ["balance compared to a baseline stored in the contract", "the trigger is a contract read, not a server", "anyone can pull the trigger once it drops"],
      },
      {
        k: "Bunker mode",
        h: "One hold, everything sealed.",
        p: "On Robinhood Chain, one hold moves your tokenized stocks and your ETH, except a little for fees, into a brand new Winternitz vault. No elliptic-curve key stands behind it. On Elysium you deposit HYPE into a vault directly.",
        bullets: ["ETH and tokenized stocks, same vault", "one approval per token, then one call", "sealed until you sign a withdrawal"],
      },
    ],
  },
  canary: {
    h: "the canary and\nthe bunker.",
    p1: "The canary is HYPE at a wallet nobody has the key to. Its public key is published; its private key was never chosen. If the balance drops, someone derived a private key from a public one.",
    p2: "Arm the bunker and your escape waits, approved and unsent. Once the canary is dead, anyone can fire it, and your tokens move into the hash-locked vault you named. Nowhere else.",
    cta1: "See the canary",
    cta2: "Open a vault",
    alive: "The canary is alive.",
    dead: "The canary is dead.",
    desc: "HYPE on Elysium at a wallet whose private key was never chosen. Only someone who derives it from the public key could move it.",
    holds: "holds",
    armed: "escapes armed",
    checked: "checked",
  },
  safest: { h: "safest coins right now", more: "all coins" },
  timeline: {
    h: "the road to q-day",
    hint: "drag or scroll sideways",
    events: [
      { y: "1994", t: "Shor's algorithm", p: "Peter Shor shows a quantum computer could factor numbers and solve discrete logs fast. In principle that breaks RSA and the elliptic curves behind every crypto wallet.", k: "closer" },
      { y: "2001", t: "15 = 3 × 5", p: "IBM runs Shor's algorithm on a 7 qubit machine and factors 15. Tiny, but it works.", k: "closer" },
      { y: "2019", t: "Sycamore", p: "Google's 53 qubit chip finishes a task in minutes that it says a supercomputer would need thousands of years for.", k: "closer" },
      { y: "2021", t: "Eagle", p: "IBM crosses 100 qubits on one chip with Eagle, at 127.", k: "closer" },
      { y: "2023", t: "Condor", p: "IBM's Condor passes 1,000 qubits on a single processor.", k: "closer" },
      { y: "2024", t: "Post-quantum standards", p: "NIST publishes its first post-quantum signature and encryption standards, including SLH-DSA, a hash-based signature. qHOST vaults use a simpler hash-based scheme, not that standard.", k: "defense" },
      { y: "2024", t: "AlphaQubit", p: "Google DeepMind's AI decodes quantum errors better than the best hand-built methods. AI is now helping build the machine.", k: "ai" },
      { y: "2024", t: "Willow", p: "Google's 105 qubit Willow chip shows errors falling as the code grows, the threshold the field chased for decades.", k: "closer" },
      { y: "2025", t: "Majorana 1", p: "Microsoft unveils a chip built on topological qubits, a new route to stable machines.", k: "closer" },
      { y: "2025", t: "Under a million", p: "A new estimate says RSA-2048 could fall to under a million noisy qubits in under a week, down from 20 million in 2019.", k: "closer" },
      { y: "2025", t: "6,100 qubits", p: "Caltech holds 6,100 atom qubits in one array, the largest yet.", k: "closer" },
      { y: "now", t: "qHOST", p: "Hash-locked vaults on Robinhood Chain since October 11, 2026, and on Elysium. Coins launched here start with a dev vault behind a Winternitz key.", k: "defense" },
      { y: "?", t: "q-day", p: "The day a quantum computer can derive a wallet's private key from its public key. Nobody knows the date. The watchtower keeps an estimate.", k: "closer" },
    ],
  },
  watchtower: {
    h: "the watchtower",
    p: "A script reads four quantum computing news feeds every 15 minutes. Headlines are scored by keyword, and the strong ones move the q-day clock by a day. It is an estimate made from headlines, not a forecast. Launches and vault deposits on qHOST land in the same log.",
    cta: "Scan a wallet",
  },
  outro: {
    h: ["launch before ", "q-day does."],
    p: "Name, ticker, picture. Hold the button. Your coin goes live on Robinhood Chain, paired against a tokenized stock, with its dev vault and post-quantum identity in the same flow.",
    note: "built on the idea of leslie lamport, who first signed with nothing but hashes in 1979. a ghost leaves no key behind.",
    cta: "Launch a coin",
  },
  launch: {
    lede: "Your coin goes live on Robinhood Chain, in a Karat pool paired against a tokenized stock. In the same flow it gets a hash-locked dev vault for its fees and a post-quantum identity for its dev, both written on chain.",
    ships: [
      { t: "Karat pool", p: "the coin, its pool against a tokenized stock and your first buy" },
      { t: "winternitz dev vault", p: "a fresh hash-locked vault; creator fees sweep into it" },
      { t: "post-quantum identity", p: "32 one-time keys under a merkle root, written on chain" },
    ],
    scoreNote: "Starts with the dev-vault part of its q-safe score. Sweep fees into the vault and get holders shielded to climb.",
  },
  coins: {
    lede: "The q-safe score adds up how much of a coin sits behind hash-based keys: fees swept into the dev vault (40), an open dev vault (35), and the share of top holders with their own vault (25).",
    tabs: ["Safest", "Newest", "Market cap", "Wall of shame"],
  },
  scan: {
    lede: "Paste any Solana wallet address (Robinhood Chain works too). We read what it holds and how long its key has been public, then score how much a quantum computer could take on q-day.",
    tabs: ["Exposure scanner", "Crack a key"],
  },
  bunker: {
    lede: "ETH and stocks in a qHOST vault sit under a hash with no elliptic-curve key behind it. They only move with a one-time Winternitz signature, made from keccak-256 hash chains in your browser.",
    tabs: ["Vaults", "Auto-bunker", "Canary", "How it opens"],
  },
} as const;
