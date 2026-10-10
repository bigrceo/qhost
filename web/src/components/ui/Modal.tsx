"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";

/* Le store « suis-je sur le client ? » : rien à écouter, deux instantanés. */
const subscribeNoop = () => () => {};
const isClient = () => true;
const isServer = () => false;

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 460,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidth?: number;
}) {
  /* La modale est rendue dans un portail sur <body>.
     Sans ça, un simple `transform` sur un ancêtre (le header réduit son bouton)
     devient le référentiel des éléments `fixed` : la modale se positionnerait
     par rapport à ce bouton et hériterait de son échelle.
     `mounted` vaut false côté serveur et pendant l'hydratation, true ensuite —
     sans setState dans un effet. */
  const mounted = useSyncExternalStore(subscribeNoop, isClient, isServer);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ type: "spring", bounce: 0, duration: 0.35 }}
            className="relative flex max-h-[85vh] w-full flex-col overflow-hidden rounded-[20px] bg-card ring-1 ring-white/10"
            style={{ maxWidth, boxShadow: "0 24px 64px -12px rgba(0,0,0,.7)" }}
          >
            <div className="flex items-start justify-between gap-4 px-6 pt-6">
              <div>
                {/* h3 : Inter 500 par défaut (globals.css), comme les titres de carte */}
                <h3 className="text-[20px] text-ink">{title}</h3>
                {subtitle && (
                  <p className="mt-1 text-[14px] text-muted">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-panel hover:text-ink"
              >
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden>
                  <path
                    d="M1 1l12 12M13 1L1 13"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
