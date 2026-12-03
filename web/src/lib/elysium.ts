/**
 * qHOST on Elysium (Kinetiq's L2 on Hyperliquid, chain id 99901, gas in HYPE).
 * Addresses and proof transactions come from elysium.json, written by
 * scripts/deploy-elysium.sh after a real deployment. Nothing is shown before that.
 * The Elysium RPC refuses Cloudflare Worker IPs: every read here runs in the browser.
 */
import data from "./elysium.json";

export const ELY = {
  id: 99901,
  hexId: "0x1863d",
  name: "Elysium",
  symbol: "HYPE",
  rpc: "https://rpc.elysium.kinetiq.xyz",
  explorer: "https://elysium.kinetiq.xyz/explorer",
} as const;

const a = (s?: string) => (s && /^0x[0-9a-fA-F]{40}$/.test(s) ? (s as `0x${string}`) : undefined);

export const ELY_Q = {
  deployed: data.deployed,
  day: data.day,
  verified: data.verified,
  deployer: a(data.deployer),
  vault: a(data.vault),
  identity: a(data.identity),
  bunker: a(data.bunker),
  canary: a(data.canary),
  canaryHype: data.canaryHype,
  tx: data.tx,
  proof: data.proof,
};

/** $QHOST on Elysium. Empty until the coin exists: the site says so instead of showing a guess. */
export const ELY_CA = a((process.env.NEXT_PUBLIC_ELY_CA ?? "").trim());

export const elyAddress = (x: string) => `${ELY.explorer}/address/${x}`;
export const elyTx = (h: string) => `${ELY.explorer}/tx/${h}`;
