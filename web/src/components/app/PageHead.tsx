"use client";
import { Reveal } from "@/components/motion/Reveal";
import { ConnectButton } from "./ConnectButton";

/**
 * L'en-tête commun aux pages applicatives.
 * Le titre est en Inter 500 (hérité du h1 global), le sous-titre
 * en Inter gris — la hiérarchie du template.
 */
export function PageHead({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mx-auto max-w-[760px] px-5 text-center">
      <Reveal onLoad delay={0.1} duration={0.8}>
        <h1 className="text-[40px] leading-[1.06] sm:text-[56px]">{title}</h1>
      </Reveal>
      <Reveal onLoad delay={0.2} duration={0.8}>
        <p className="mx-auto mt-4 max-w-[520px] text-[17px] leading-relaxed text-muted">
          {subtitle}
        </p>
      </Reveal>
    </div>
  );
}

/**
 * L'état « connectez un wallet », commun aux pages qui lisent la chaîne.
 * Carte teintée d'or, pastille dorée avec l'icône du wallet en noir.
 */
export function ConnectPrompt({ label }: { label: string }) {
  return (
    <Reveal onLoad delay={0.35} duration={0.8}>
      <div className="relative mx-auto mt-10 max-w-[560px] overflow-hidden rounded-[24px] bg-panel-gold px-8 py-14 text-center ring-1 ring-inset ring-white/10">
        <div
          className="gold-glow pointer-events-none absolute inset-x-0 bottom-0 h-[220px] opacity-40"
          aria-hidden
        />
        <span className="relative mx-auto grid h-12 w-12 place-items-center rounded-full bg-accent text-black">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M3 7.5A2.5 2.5 0 015.5 5H18a1 1 0 011 1v1.5M3 7.5V17a2 2 0 002 2h14a1 1 0 001-1v-7a1 1 0 00-1-1H5a2 2 0 01-2-2z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="16.5" cy="14.5" r="1.3" fill="currentColor" />
          </svg>
        </span>
        <p className="relative mt-5 text-[17px] font-semibold text-ink">{label}</p>
        <div className="relative mt-6 flex justify-center">
          <ConnectButton />
        </div>
      </div>
    </Reveal>
  );
}
