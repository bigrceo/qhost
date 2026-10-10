"use client";

import { createConfig, http } from "wagmi";
import { defineChain } from "viem";
import { injected, walletConnect } from "wagmi/connectors";
import { CHAIN } from "./chain";

/** Robinhood Chain, définie à l'identique de l'ancien site. */
export const robinhoodChain = defineChain({
  id: CHAIN.id,
  name: CHAIN.name,
  nativeCurrency: CHAIN.nativeCurrency,
  rpcUrls: { default: { http: [process.env.NEXT_PUBLIC_RPC_URL || CHAIN.rpcUrl] } },
  blockExplorers: { default: { name: "Blockscout", url: CHAIN.explorer } },
  /*
   * Pas de multicall3 : celui déployé à l'adresse canonique sur cette chaîne
   * existe mais son `aggregate3` revert. Les lectures groupées passent donc
   * par des eth_call individuels, en parallèle (voir useBalances).
   */
});

/**
 * L'identifiant WalletConnect de l'ancien site est public (il était dans son
 * bundle). On le garde par défaut, tout en laissant la possibilité de le
 * remplacer par le vôtre via l'environnement.
 */
const WC_PROJECT_ID =
  process.env.NEXT_PUBLIC_WALLETCONNECT_ID ?? "ab99131c6aabebc7f9ad030d89dfa4de";

export const wagmiConfig = createConfig({
  chains: [robinhoodChain],
  connectors: [
    injected({ shimDisconnect: true }),
    walletConnect({ projectId: WC_PROJECT_ID, showQrModal: true }),
  ],
  transports: { [robinhoodChain.id]: http(process.env.NEXT_PUBLIC_RPC_URL || CHAIN.rpcUrl) },
  ssr: true,
});
