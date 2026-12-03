import { BRAND } from "@/lib/brand";
import { ELY_CA } from "@/lib/elysium";

/** The older coins, stated plainly at the bottom of the page. No copy button: the one to copy is the Elysium address. */
export function Coins() {
  const row = { display: "grid", gridTemplateColumns: "minmax(0,170px) minmax(0,1fr)", gap: 14, padding: "10px 0", borderTop: "1px solid var(--line)", fontSize: 12.5, color: "var(--mute)" } as const;
  return (
    <div style={{ maxWidth: 860 }}>
      <p style={{ fontSize: 14, color: "var(--ink2)", lineHeight: 1.6, margin: "0 0 14px" }}>
        The coin to look for tonight is the Elysium one{ELY_CA ? "" : ", posted on @qhostworld at launch"}. Two older $QHOST tokens exist from October, launched by the same team. They are separate tokens: no bridge, no conversion.
      </p>
      <div style={row}><span>Robinhood Chain · Oct 10, 2026</span><span style={{ overflowWrap: "anywhere" }}>{BRAND.ca}</span></div>
      {BRAND.caSol && <div style={row}><span>Solana · Oct 13, 2026</span><span style={{ overflowWrap: "anywhere" }}>{BRAND.caSol}</span></div>}
    </div>
  );
}
