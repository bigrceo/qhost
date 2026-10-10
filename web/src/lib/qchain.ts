/** qOMPUTE's own contracts on Robinhood Chain. Empty until deployed. */
const a = (s?: string) => (s && /^0x[0-9a-fA-F]{40}$/.test(s) ? (s as `0x${string}`) : undefined);
export const Q = {
  vault: a(process.env.NEXT_PUBLIC_QVAULT),
  identity: a(process.env.NEXT_PUBLIC_QIDENTITY),
  bunker: a(process.env.NEXT_PUBLIC_QBUNKER),
  canary: a(process.env.NEXT_PUBLIC_CANARY),
  deployBlock: BigInt(process.env.NEXT_PUBLIC_QDEPLOY_BLOCK ?? "0"),
};
export const Q_READY = !!Q.vault && !!Q.identity;
