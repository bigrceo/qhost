"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { useWallet, shortAddress } from "./wallet";
import { CHAIN } from "@/lib/chain";

/**
 * L'or des CTA primaires — le même dégradé que `Button variant="gold"`.
 * Le bouton de swap l'importe d'ici : une seule source pour la couleur.
 */
export const GOLD_GRADIENT =
  "linear-gradient(110deg, #ffd34d 0%, #f5be09 55%, #ecb500 100%)";
export const GOLD_GLOW =
  "inset 0 1px 0 rgba(255,255,255,.35), 0 8px 24px -6px rgba(245,190,9,.45)";

/** Nom lisible pour chaque connecteur wagmi. */
const LABEL: Record<string, string> = {
  injected: "Browser wallet",
  walletConnect: "WalletConnect",
};

const MENU =
  "absolute right-0 z-50 mt-2 overflow-hidden rounded-[14px] bg-card p-1.5 ring-1 ring-white/10 shadow-[0_16px_40px_-10px_rgba(0,0,0,.6)]";

export function ConnectButton({ full = false }: { full?: boolean }) {
  const w = useWallet();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);

  /*
   * Mauvais réseau : on propose la bascule, mais on garde toujours l'accès au
   * changement de wallet. Sans ça, quelqu'un connecté sur la mauvaise chaîne
   * se retrouve coincé, sans aucun moyen de se déconnecter.
   */
  if (w.isConnected && w.wrongChain) {
    return (
      <div className="relative">
        <div className={`flex items-center gap-1.5 ${full ? "w-full" : ""}`}>
          <button
            type="button"
            onClick={w.switchToChain}
            className={`rounded-full bg-orange px-5 py-3 text-[15px] font-semibold text-black transition-transform hover:scale-[1.02] ${full ? "flex-1" : ""}`}
          >
            Switch to {CHAIN.name}
          </button>
          <button
            type="button"
            onClick={() => setMenu((v) => !v)}
            aria-label="Wallet options"
            className="grid h-[42px] w-[38px] shrink-0 place-items-center rounded-full bg-panel-2 text-muted ring-1 ring-line transition-colors hover:text-ink"
          >
            <svg width="11" height="7" viewBox="0 0 12 8" fill="none" aria-hidden>
              <path
                d="M1 1.5 6 6.5l5-5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
        {menu && (
          <div className={`${MENU} w-52`}>
            <p className="px-3 pb-1.5 pt-2 text-[12px] text-muted-2">
              {shortAddress(w.address)}
            </p>
            <button
              type="button"
              onClick={() => {
                w.disconnect();
                setMenu(false);
              }}
              className="w-full rounded-[10px] px-3 py-2.5 text-left text-[14px] text-red transition-colors hover:bg-panel"
            >
              Disconnect / change wallet
            </button>
          </div>
        )}
      </div>
    );
  }

  if (w.isConnected) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setMenu((v) => !v)}
          className={`rounded-full bg-panel-2 px-5 py-3 text-[15px] font-semibold text-ink ring-1 ring-line transition-[box-shadow] hover:ring-white/25 ${full ? "w-full" : ""}`}
        >
          {shortAddress(w.address)}
        </button>
        {menu && (
          <div className={`${MENU} w-48`}>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(w.address ?? "");
                setMenu(false);
              }}
              className="w-full rounded-[10px] px-3 py-2.5 text-left text-[14px] text-ink transition-colors hover:bg-panel"
            >
              Copy address
            </button>
            <button
              type="button"
              onClick={() => {
                w.disconnect();
                setMenu(false);
              }}
              className="w-full rounded-[10px] px-3 py-2.5 text-left text-[14px] text-red transition-colors hover:bg-panel"
            >
              Disconnect
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`rounded-full py-3.5 text-[15px] font-medium text-black transition-transform hover:scale-[1.02] ${full ? "w-full" : "px-8"}`}
        style={{ backgroundImage: GOLD_GRADIENT, boxShadow: GOLD_GLOW }}
      >
        Connect wallet
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Connect wallet"
        maxWidth={380}
      >
        <div className="p-5 pt-3">
          {w.connectors.map((c) => (
            <button
              key={c.uid}
              type="button"
              disabled={w.isPending}
              onClick={() => {
                w.connect({ connector: c });
                setOpen(false);
              }}
              className="group mb-2 flex w-full items-center justify-between rounded-[14px] border border-line bg-panel px-4 py-3.5 text-left transition-colors hover:border-accent/50 disabled:opacity-50"
            >
              <span className="text-[15px] font-semibold text-ink">
                {LABEL[c.id] ?? c.name}
              </span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden
                className="text-muted transition-colors group-hover:text-accent"
              >
                <path
                  d="M3 7h8M7.5 3.5L11 7l-3.5 3.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          ))}
          <p className="mt-3 text-[12px] leading-relaxed text-muted-2">
            We never ask for your seed phrase and never hold your funds. Every
            transaction is signed by you.
          </p>
        </div>
      </Modal>
    </>
  );
}
