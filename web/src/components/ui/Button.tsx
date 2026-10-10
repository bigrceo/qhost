import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

/**
 * Les boutons du template Goldify, reproduits d'après son DOM.
 *
 *  1. un anneau extérieur  → blanc à 6 %, flouté (backdrop-blur 10px),
 *                            rayon 200px, padding 5px
 *  2. la pilule            → or plein (primaire) ou blanc à 6 % (secondaire),
 *                            texte Inter 16px / 500, padding 13px 30px
 *  3. le rond à droite     → 31px, collé à droite, contient la flèche.
 *                            Il vient de l'ancien site ; sur or il est noir.
 */

type Variant = "gold" | "dark" | "plain";

const PILL: Record<
  Exclude<Variant, "plain">,
  { style: CSSProperties; text: string; dot: string; arrow: string }
> = {
  gold: {
    style: {
      backgroundImage:
        "linear-gradient(110deg, #dbe3ff 0%, #b9c8ff 55%, #a9baf5 100%)",
      boxShadow:
        "inset 0 1px 0 rgba(255,255,255,.35), 0 10px 28px -10px rgba(185,200,255,.6)",
    },
    text: "text-black",
    dot: "bg-black",
    arrow: "#b9c8ff",
  },
  dark: {
    style: {
      backgroundColor: "rgba(255,255,255,.06)",
      boxShadow: "inset 0 0 0 1px rgba(255,255,255,.1)",
    },
    text: "text-white",
    dot: "bg-white",
    arrow: "#0a0a0a",
  },
};

function Arrow({ size = 13, color = "#0a0a0a" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden>
      <path
        d="M3 7h8M7.5 3.5L11 7l-3.5 3.5"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Button({
  children,
  href = "#",
  variant = "gold",
  size = "md",
  arrow = true,
  className = "",
}: {
  children: ReactNode;
  href?: string;
  variant?: Variant;
  size?: "xs" | "sm" | "md";
  arrow?: boolean;
  className?: string;
}) {
  /* Variante discrète : pilule translucide, sans anneau ni flèche. */
  if (variant === "plain") {
    return (
      <Link
        href={href}
        className={`inline-flex items-center justify-center rounded-full bg-white/[.06] font-medium text-ink ring-1 ring-inset ring-white/10 backdrop-blur-[10px] transition-transform duration-200 hover:scale-[1.02] ${
          size === "md" ? "px-8 py-4 text-[16px]" : "px-6 py-2.5 text-[14px]"
        } ${className}`}
      >
        {children}
      </Link>
    );
  }

  const pill = PILL[variant];
  const dot = size === "md" ? 31 : size === "sm" ? 26 : 22;
  const pad =
    size === "md"
      ? { paddingBlock: 13, paddingLeft: 30, paddingRight: arrow ? 48 : 30 }
      : size === "sm"
        ? { paddingBlock: 8, paddingLeft: 20, paddingRight: arrow ? 42 : 20 }
        : { paddingBlock: 7, paddingLeft: 14, paddingRight: arrow ? 36 : 14 };

  return (
    <Link
      href={href}
      className={`group inline-flex shrink-0 rounded-full bg-white/[.06] p-[5px] backdrop-blur-[10px] transition-transform duration-200 hover:scale-[1.02] ${className}`}
    >
      <span
        className="relative inline-flex items-center rounded-full"
        style={{ ...pad, ...pill.style }}
      >
        <span
          className={`whitespace-nowrap font-medium ${pill.text} ${
            size === "md"
              ? "text-[16px]"
              : size === "sm"
                ? "text-[14px]"
                : "text-[13px]"
          }`}
        >
          {children}
        </span>
        {arrow && (
          <span
            className={`absolute right-[8px] grid place-items-center rounded-full ${pill.dot} transition-transform duration-200 group-hover:translate-x-[2px]`}
            style={{ width: dot, height: dot }}
          >
            <Arrow
              size={size === "md" ? 13 : size === "sm" ? 11 : 10}
              color={pill.arrow}
            />
          </span>
        )}
      </span>
    </Link>
  );
}

/**
 * Le libellé qui coiffe chaque section : de simples petites capitales
 * dorées, espacées — ni fond, ni bordure, ni point.
 */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block text-[12px] font-medium uppercase tracking-[0.2em] text-accent">
      {children}
    </span>
  );
}
