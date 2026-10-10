"use client";

import { useState } from "react";

/**
 * L'image d'un token lancé.
 *
 * Le `logoURI` est fourni par le créateur : c'est une URL arbitraire, du
 * contenu tiers. On la charge sans référent, on ne la laisse jamais casser la
 * mise en page, et on retombe sur une pastille d'initiales déterministe dès
 * qu'elle échoue ou qu'elle manque. Rien de ce qu'un créateur écrit ne doit
 * pouvoir abîmer une page.
 */
function hueFor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 360;
  return h;
}

export function TokenImage({
  uri,
  symbol,
  size = 44,
  className = "",
}: {
  uri?: string;
  symbol: string;
  size?: number;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const ok = uri && /^https?:\/\//i.test(uri) && !broken;

  if (ok) {
    return (
      <span
        className={`inline-flex shrink-0 overflow-hidden rounded-full bg-card ring-1 ring-white/10 ${className}`}
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={uri}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  const h = hueFor(symbol);
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-sans font-semibold text-white ring-1 ring-white/10 ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        background: `linear-gradient(140deg, hsl(${h} 60% 32%), hsl(${(h + 40) % 360} 55% 18%))`,
      }}
      aria-hidden
    >
      {symbol.slice(0, 2).toUpperCase()}
    </span>
  );
}
