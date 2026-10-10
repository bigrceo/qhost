import Link from "next/link";
import { Logo } from "./Logo";
import { XIcon } from "./XIcon";
import { BRAND } from "@/lib/brand";
import { CHAIN, ECONOMICS } from "@/lib/chain";

/**
 * Le footer XL, façon Goldify : une grande carte teintée d'or, arrondie à
 * 40px, posée sur le noir de la page. Une lueur dorée monte du bas de page,
 * derrière la carte — c'est elle qui remplace la photo de l'ancien template.
 * Trois colonnes de liens et une barre de bas de page.
 */

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Markets", href: "/" },
      { label: "Launch a token", href: "/launch" },
      { label: "Team", href: "/team" },
    ],
  },
  {
    title: "Learn",
    links: [
      { label: "Docs", href: "/docs" },
      { label: "Pair assets", href: "/docs#pairs" },
      { label: "Fees", href: "/docs#fees" },
      { label: "Risks", href: "/docs#risks" },
      { label: "Contracts", href: "/docs#contracts" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of Service", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Explorer", href: CHAIN.explorer },
    ],
  },
];

/** `bare` : pas de lueur (pages applicatives, qui ont déjà leur décor). */
export function Footer({ bare = false }: { bare?: boolean } = {}) {
  return (
    <footer className="relative isolate overflow-hidden bg-bg px-4 pb-4 pt-4">
      {!bare && (
        <div
          aria-hidden
          className="gold-glow pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[420px] opacity-50"
        />
      )}

      <div className="mx-auto max-w-[1160px] rounded-[40px] bg-panel-gold p-8 ring-1 ring-white/10 sm:p-12">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,1fr))]">
          <div>
            <Logo size={34} />
            <p className="mt-4 max-w-[300px] text-[15px] leading-relaxed text-muted">
              Launch a token on {CHAIN.name} paired against a real asset. Its
              trading fees are paid to holders in that asset, claimed straight
              from the token.
            </p>
            <div className="mt-6 flex items-center gap-2.5">
              <Link
                href={BRAND.social.x}
                target="_blank"
                rel="noreferrer"
                aria-label={`${BRAND.name} on X`}
                className="grid h-[44px] w-[44px] shrink-0 place-items-center rounded-full bg-panel-2 text-ink transition-transform hover:scale-[1.05]"
              >
                <XIcon size={16} />
              </Link>
            </div>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="text-[16px] font-medium text-ink">{col.title}</p>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="text-[15px] text-muted transition-colors hover:text-ink"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 border-t border-line pt-6">
          <p className="text-[13px] leading-relaxed text-muted-2">
            Tokens such as GLD, NVDA and SPY are issued by third parties and track the
            price of an ETF or a share. Holding one is not holding gold, oil or the
            share: no physical delivery, no redemption, no shareholder rights. Karat
            distributes them to holders out of a pool&apos;s own fees, between{" "}
            {ECONOMICS.minFeePips / 10_000}% and {ECONOMICS.maxFeePips / 10_000}% per
            trade, on top of network costs. Contracts are unaudited. Nothing here is
            investment advice.
          </p>
          <p className="mt-4 text-[13px] text-muted-2">
            © {new Date().getFullYear()} {BRAND.name}.
          </p>
        </div>
      </div>
    </footer>
  );
}
