"use client";

import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { CHAIN } from "@/lib/chain";

/** Le wallet, vu par l'interface : un seul point d'entrée. */
export function useWallet() {
  const { address, isConnected, chainId } = useAccount();
  const { connectors, connect, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();

  return {
    address,
    isConnected,
    /* Connecté mais sur la mauvaise chaîne : l'interface doit le signaler. */
    wrongChain: isConnected && chainId !== CHAIN.id,
    connectors,
    connect,
    disconnect,
    isPending,
    switchToChain: () => switchChain({ chainId: CHAIN.id }),
  };
}

export const shortAddress = (a?: string) =>
  a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "";
