"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "./Logo";
import { XIcon } from "./XIcon";
import { Button } from "@/components/ui/Button";
import { ConnectButton } from "@/components/app/ConnectButton";
import { BRAND } from "@/lib/brand";

/**
 * La pilule de navigation flottante du template Goldify.
 *
 * Relevé sur le template : fixed, padding-block 20px, pilule de 800px de
 * large sur fond noir translucide flouté, rayon 200px, anneau blanc à 10 %
 * en inset et ombre portée profonde. Logo à gauche, liens au centre en
 * #8a8a8a (blancs au survol ou actifs), CTA or à droite.
 *
 * Sous 1024px les liens disparaissent au profit du panneau déroulant.
 */

const PILL_SHADOW =
  "inset 0 0 0 1px rgba(255,255,255,.1), 0 10px 30px -10px rgba(0,0,0,.7)";

export type NavItem = { label: string; href: string };

export function Header({
  nav,
  ctaLabel,
  ctaHref,
  ctaVariant = "gold",
  activeHref,
  wallet = false,
}: {
  nav: NavItem[];
  ctaLabel: string;
  ctaHref: string;
  ctaVariant?: "dark" | "gold";
  activeHref?: string;
  /** true sur les pages applicatives : le CTA devient la connexion wallet. */
  wallet?: boolean;
}) {
  const [open, setOpen] = useState(false);

  /* Le menu ouvert verrouille le scroll, comme sur le template. */
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-4 py-5">
        <div
          className="mx-auto flex w-full max-w-[800px] items-center justify-between gap-2 rounded-full bg-black/60 p-[8px] pl-3 backdrop-blur-xl sm:p-[10px] sm:pl-4"
          style={{ boxShadow: PILL_SHADOW }}
        >
          <Link href="/" aria-label="Home" className="min-w-0 shrink">
            <Logo size={30} className="[&>span:last-child]:hidden min-[380px]:[&>span:last-child]:inline" />
          </Link>

          <nav className="hidden items-center gap-7 lg:flex">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[14px] font-medium transition-colors hover:text-ink ${
                  activeHref === item.href ? "text-ink" : "text-muted"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href={BRAND.social.x}
              target="_blank"
              rel="noreferrer"
              aria-label={`${BRAND.name} on X`}
              className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-panel hover:text-ink sm:h-[38px] sm:w-[38px]"
            >
              <XIcon />
            </Link>
            {wallet ? (
              <span className="scale-[0.82] sm:scale-90">
                <ConnectButton />
              </span>
            ) : (
              <>
                <span className="hidden sm:inline-flex">
                  <Button href={ctaHref} variant={ctaVariant} size="sm">
                    {ctaLabel}
                  </Button>
                </span>
                <span className="inline-flex sm:hidden">
                  <Button href={ctaHref} variant={ctaVariant} size="xs">
                    {ctaLabel}
                  </Button>
                </span>
              </>
            )}

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-accent text-black transition-transform hover:scale-[1.05] sm:h-[38px] sm:w-[38px] lg:hidden"
            >
              {open ? <CloseIcon /> : <BurgerIcon />}
            </button>
          </div>
        </div>

        {/* Panneau déroulant, ancré sous la pilule : carte opaque sur le noir */}
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ type: "spring", bounce: 0, duration: 0.35 }}
              className="mx-auto mt-2 w-full max-w-[800px] overflow-hidden rounded-[20px] bg-card p-3 ring-1 ring-white/10 lg:hidden"
              style={{ boxShadow: "0 20px 40px -16px rgba(0,0,0,.7)" }}
            >
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-[12px] px-3 py-3 text-[16px] font-medium text-ink transition-colors hover:bg-panel"
                >
                  {item.label}
                </Link>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Le voile sombre flouté quand le menu est ouvert */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-md lg:hidden"
          />
        )}
      </AnimatePresence>
    </>
  );
}

function BurgerIcon() {
  return (
    <svg width="16" height="12" viewBox="0 0 16 12" fill="none" aria-hidden>
      <path
        d="M1 1h14M1 6h14M1 11h14"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path
        d="M1 1l12 12M13 1L1 13"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
