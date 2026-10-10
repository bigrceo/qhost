"use client";

import { useQuery } from "@tanstack/react-query";

/**
 * Les données indexées d'un token : holders et trades, complets.
 *
 * Tout vient de `/api/token/[addr]`, qui scanne les logs côté serveur depuis le
 * bloc de déploiement et met en cache. On ne le fait pas dans le navigateur :
 * une fenêtre glissante lue depuis le client donnerait une liste de holders
 * silencieusement incomplète, et une liste fausse est pire que pas de liste.
 */
export type IndexedHolder = { address: string; balance: string };
export type IndexedTrade = { block: string; hash: string; amount0: string; amount1: string };

export type TokenIndex = {
  ok: boolean;
  reason?: string;
  holders: IndexedHolder[];
  holderCount: number;
  trades: IndexedTrade[];
  tradeCount: number;
};

const EMPTY: TokenIndex = { ok: false, holders: [], holderCount: 0, trades: [], tradeCount: 0 };

export function useTokenIndex(token?: string) {
  const q = useQuery({
    queryKey: ["token-index", token],
    enabled: !!token,
    refetchInterval: 30_000,
    staleTime: 20_000,
    queryFn: async (): Promise<TokenIndex> => {
      const r = await fetch(`/api/token/${token}`);
      if (!r.ok) return EMPTY;
      const j = (await r.json()) as Partial<TokenIndex>;
      return { ...EMPTY, ...j };
    },
  });
  return { index: q.data ?? EMPTY, isLoading: q.isLoading };
}
