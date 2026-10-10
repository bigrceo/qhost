import { bySymbol } from "@/lib/tokens";
import { HAS_LOGO, logoPath } from "@/lib/logos";

/**
 * Pastille de ticker.
 *
 * On affiche le vrai logo de la société quand on l'a en local — usage
 * standard en finance pour identifier un titre. Sinon, repli sur une pastille
 * colorée déterministe, pour que rien ne soit jamais vide.
 */

const FIXED: Record<string, string> = {
  ETH: "#627eea",
  WETH: "#627eea",
  cbBTC: "#f7931a",
  USDC: "#2775ca",
  USDT: "#26a17b",
  USDG: "#4b7bec",
  IBM: "#0530ad",
  /* Les trois matières du cashback — mêmes teintes que --gold / --silver / --oil.
     Repli seulement si le SVG de public/logos/ manque. */
  GLD: "#f5be09",
  SLV: "#c9ced6",
  USO: "#6b5a3e",
};

/* Sur l'or et l'argent, le texte passe en noir : jamais de blanc sur or. */
const DARK_TEXT = new Set(["GLD", "SLV"]);

function hueFor(symbol: string) {
  let h = 0;
  for (let i = 0; i < symbol.length; i++) h = (h * 31 + symbol.charCodeAt(i)) % 360;
  return h;
}

export function TokenIcon({
  symbol,
  size = 28,
}: {
  symbol: string;
  size?: number;
}) {
  const token = bySymbol(symbol);
  const label = token?.name ?? symbol;

  if (HAS_LOGO.has(symbol)) {
    return (
      <span
        className="inline-flex shrink-0 overflow-hidden rounded-full bg-card ring-1 ring-white/10"
        style={{ width: size, height: size }}
        title={label}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoPath(symbol)}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  const bg = FIXED[symbol] ?? `hsl(${hueFor(symbol)} 62% 46%)`;
  const short = symbol.length > 4 ? symbol.slice(0, 4) : symbol;
  const fontSize = Math.max(7, size * (short.length >= 4 ? 0.26 : 0.34));

  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-full font-semibold ring-1 ring-white/10 ${
        DARK_TEXT.has(symbol) ? "text-black" : "text-white"
      }`}
      style={{ width: size, height: size, background: bg, fontSize }}
      title={label}
      aria-hidden
    >
      {short}
    </span>
  );
}
