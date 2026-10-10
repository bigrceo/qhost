/**
 * Construction du chemin de swap pour KaratRouter.
 *
 * Un achat part toujours d'ETH et finit sur le token. Entre les deux, tout
 * dépend de la profondeur réelle de l'actif de paire, mesurée par le scan :
 *
 *   ETH -> actif -> token          quand l'actif a un vrai pool ETH
 *   ETH -> USDG -> actif -> token  sinon, parce que sur cette chaîne la
 *                                  liquidité des actions vit côté stable
 *                                  (META : $1,5M en USDG, ~$143 en ETH)
 *
 * Les clés de pool intermédiaires viennent de `routes.json`, l'index des pools
 * v4 sans hook de la chaîne. Le pool Karat, lui, porte le hook — ce qui ne
 * gêne aucun routeur, le hook ne prend jamais de delta.
 */
import routes from "./routes.json";
import { V4 } from "./chain";
import { pairAsset } from "./pairAssets";

const ZERO = "0x0000000000000000000000000000000000000000" as const;
const USDG = "0x5fc5360d0400a0fd4f2af552add042d716f1d168";

export type Hop = {
  key: {
    currency0: `0x${string}`;
    currency1: `0x${string}`;
    fee: number;
    tickSpacing: number;
    hooks: `0x${string}`;
  };
  zeroForOne: boolean;
};

type Route = (typeof routes)[number];

/** Le pool le plus liquide reliant deux actifs, ou rien. */
function deepestPool(a: string, b: string): Route | null {
  const la = a.toLowerCase();
  const lb = b.toLowerCase();
  const found = (routes as Route[]).filter((r) => {
    const c0 = r.c0.toLowerCase();
    const c1 = r.c1.toLowerCase();
    return (c0 === la && c1 === lb) || (c0 === lb && c1 === la);
  });
  if (!found.length) return null;
  return found.sort((x, y) => (BigInt(y.liquidity) > BigInt(x.liquidity) ? 1 : -1))[0];
}

function hop(r: Route, inputIsC0: boolean): Hop {
  return {
    key: {
      currency0: r.c0 as `0x${string}`,
      currency1: r.c1 as `0x${string}`,
      fee: r.fee,
      tickSpacing: r.tickSpacing,
      hooks: ZERO,
    },
    zeroForOne: inputIsC0,
  };
}

/** Les sauts qui mènent d'ETH natif à `asset`. Vide si aucun chemin. */
export function hopsToAsset(asset: string): Hop[] {
  const direct = deepestPool(ZERO, asset);
  const meta = pairAsset(asset);
  // Une route ETH directe n'est empruntée que si le scan la juge assez profonde :
  // un pool à $143 de profondeur est un pool qui existe, pas un pool utilisable.
  if (direct && meta?.ethRouted) {
    return [hop(direct, direct.c0.toLowerCase() === ZERO)];
  }
  const toUsdg = deepestPool(ZERO, USDG);
  const usdgToAsset = deepestPool(USDG, asset);
  if (toUsdg && usdgToAsset) {
    return [
      hop(toUsdg, toUsdg.c0.toLowerCase() === ZERO),
      hop(usdgToAsset, usdgToAsset.c0.toLowerCase() === USDG),
    ];
  }
  // Rien via USDG : on retombe sur la route ETH même mince, plutôt que rien.
  return direct ? [hop(direct, direct.c0.toLowerCase() === ZERO)] : [];
}

/** Le saut final : l'actif de paire vers le token Karat, sur son propre pool. */
export function karatHop(
  token: string,
  asset: string,
  tokenIs0: boolean,
  hookAddress: string,
  buying: boolean,
): Hop {
  const [c0, c1] = tokenIs0 ? [token, asset] : [asset, token];
  return {
    key: {
      currency0: c0 as `0x${string}`,
      currency1: c1 as `0x${string}`,
      // Frais dynamique : le hook renvoie la valeur à chaque swap.
      fee: 0x800000,
      tickSpacing: 200,
      hooks: hookAddress as `0x${string}`,
    },
    // Acheter le token, c'est vendre l'actif : zeroForOne quand l'actif est c0.
    zeroForOne: buying ? !tokenIs0 : tokenIs0,
  };
}

/** Le chemin complet d'un achat en ETH. */
export function buyPath(
  token: string,
  asset: string,
  tokenIs0: boolean,
  hookAddress: string,
): Hop[] {
  const lead = hopsToAsset(asset);
  if (!lead.length) return [];
  return [...lead, karatHop(token, asset, tokenIs0, hookAddress, true)];
}

/** Vendre : un seul saut, du token vers l'actif de paire. */
export function sellPath(
  token: string,
  asset: string,
  tokenIs0: boolean,
  hookAddress: string,
): Hop[] {
  return [karatHop(token, asset, tokenIs0, hookAddress, false)];
}

export const UNIVERSAL_ROUTER = V4.universalRouter;
