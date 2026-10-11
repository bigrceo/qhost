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
  "#eceef0";
export const GOLD_GLOW =
  "none";

/** Nom lisible pour chaque connecteur wagmi. */
const LABEL: Record<string, string> = {
  injected: "Browser wallet",
  walletConnect: "WalletConnect",
};

const MENU =
  "absolute right-0 z-50 mt-2 overflow-hidden rounded-[14px] bg-card p-1.5 ring-1 ring-white/10 shadow-[0_16px_40px_-10px_rgba(0,0,0,.6)]";

/**
 * What a visitor can actually use to connect.
 * With a wallet in the browser: one tap. Without one (most phones): open this page inside
 * a wallet app. Never a button that silently does nothing.
 */
function ConnectChoices({ w, close }: { w: ReturnType<typeof useWallet>; close: () => void }) {
  const [err, setErr] = useState("");
  const hasInjected = typeof window !== "undefined" && typeof (window as unknown as { ethereum?: unknown }).ethereum !== "undefined";
  const here = typeof window !== "undefined" ? window.location.href : "https://qhost.world/launch";
  const bare = here.replace(/^https?:\/\//, "");
  const injected = w.connectors.filter((c) => c.id !== "walletConnect");
  // several wallets announce themselves (EIP-6963); hide the generic entry when a named one exists
  const named = injected.filter((c) => c.id !== "injected");
  const list = hasInjected ? (named.length ? named : injected) : [];
  const row = "group mb-2 flex w-full items-center justify-between rounded-[14px] border border-line bg-panel px-4 py-3.5 text-left transition-colors hover:border-accent/50 disabled:opacity-50";
  const go = (c: (typeof w.connectors)[number]) => {
    setErr("");
    w.connect({ connector: c }, { onSuccess: close, onError: (e) => setErr(/rejected|denied/i.test(e.message) ? "You cancelled the request in your wallet." : e.message.split("\n")[0].slice(0, 140)) });
  };
  const apps: [string, string][] = [
    ["MetaMask", `https://metamask.app.link/dapp/${bare}`],
    ["Coinbase Wallet", `https://go.cb-w.com/dapp?cb_url=${encodeURIComponent(here)}`],
    ["Trust Wallet", `https://link.trustwallet.com/open_url?coin_id=60&url=${encodeURIComponent(here)}`],
    ["OKX Wallet", `https://www.okx.com/download?deeplink=${encodeURIComponent("okx://wallet/dapp/url?dappUrl=" + encodeURIComponent(here))}`],
  ];
  return (
    <>
      {list.map((c) => (
        <button key={c.uid} type="button" disabled={w.isPending} onClick={() => go(c)} className={row}>
          <span className="text-[15px] font-semibold text-ink">{LABEL[c.id] ?? c.name}</span><span className="text-muted">→</span>
        </button>
      ))}
      {!hasInjected && (
        <>
          <p className="mb-3 text-[13px] leading-relaxed text-muted">No wallet found in this browser. Open qHOST inside your wallet app, then launch from there:</p>
          {apps.map(([n, href]) => (
            <a key={n} href={href} className={row}><span className="text-[15px] font-semibold text-ink">Open in {n}</span><span className="text-muted">↗</span></a>
          ))}
          <button type="button" className={row} onClick={() => { navigator.clipboard?.writeText(here); setErr("Link copied. Paste it in your wallet's browser."); }}>
            <span className="text-[15px] font-semibold text-ink">Copy link for another wallet</span><span className="text-muted">⧉</span>
          </button>
        </>
      )}
      {err && <p className="mb-2 text-[12.5px] text-orange">{err}</p>}
    </>
  );
}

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
          className={`rounded-[11px] bg-panel-2 px-4 py-2.5 text-[14px] font-medium text-ink ring-1 ring-line transition-[box-shadow] hover:ring-white/25 ${full ? "w-full" : ""}`}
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
        className={`rounded-[11px] py-2.5 text-[14px] font-medium text-black transition-transform hover:scale-[1.02] ${full ? "w-full" : "px-5"}`}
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
          <ConnectChoices w={w} close={() => setOpen(false)} />
          <p className="mt-3 text-[12px] leading-relaxed text-muted-2">
            We never ask for your seed phrase and never hold your funds. Every
            transaction is signed by you.
          </p>
        </div>
      </Modal>
    </>
  );
}
