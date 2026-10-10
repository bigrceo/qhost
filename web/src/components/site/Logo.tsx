import { BRAND } from "@/lib/brand";

/**
 * Le logo : une pièce frappée.
 *
 * Un launchpad frappe des tokens, et celui-ci les frappe dans l'or. D'où le
 * disque plutôt que le carré arrondi que tout le monde utilise, le listel
 * gravé en creux qui fait lire « pièce » et non « lettre dans un rond », et le
 * K frappé dessus. Ce K est celui du mot-symbole (Unbounded 600), vectorisé :
 * la pièce et le nom parlent la même langue.
 *
 * Le mot-symbole est en Unbounded, large et frappé comme une légende de
 * monnaie, et se termine par un point doré.
 */
export function LogoMark({ size = 32 }: { size?: number }) {
  const id = `karat-coin-${size}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden
      className="shrink-0"
    >
      <defs>
        <linearGradient id={id} x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffd970" />
          <stop offset="48%" stopColor="#f5be09" />
          <stop offset="100%" stopColor="#c99400" />
        </linearGradient>
      </defs>

      {/* Le flan */}
      <circle cx="16" cy="16" r="16" fill={`url(#${id})`} />

      {/* Le listel, gravé en creux */}
      <circle cx="16" cy="16" r="13" stroke="#0a0a0a" strokeOpacity="0.28" strokeWidth="1.1" />

      {/* Le K du mot-symbole (Unbounded 600), frappé sur la pièce */}
      <path transform="translate(8.1 22.5) scale(0.01733 -0.01733)" fill="#0a0a0a" d="M73 0V750H261V152L210 190L654 750H854L243 0ZM432 363 568 480 864 0H650Z" />
    </svg>
  );
}

export function Logo({
  size = 32,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      <span className="font-wordmark text-[19px] font-semibold tracking-[-0.02em] text-ink">
        {BRAND.name}
        <span className="text-accent">.</span>
      </span>
    </span>
  );
}
