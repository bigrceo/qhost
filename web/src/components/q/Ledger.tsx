import type { ChipState } from "./QubitChip";

const ROWS = [
  ["recv 12.0 HYPE", "archived"],
  ["swap 3.1 HYPE → kHYPE", "archived"],
  ["send 1.5 HYPE", "archived"],
  ["recv 40 HYPE", "archived"],
  ["swap 8 HYPE → USDC", "archived"],
  ["claim fees", "archived"],
];
const GL = "▖▗▘▝▚▞░▒▓█<>=+*%$#@/\\|01";
const scr = (n: number, seed: number) => Array.from({ length: n }, (_, i) => GL[(seed * 31 + i * 17) % GL.length]).join("");

/** The wallet card beside the chip in the scroll story. */
export function Ledger({ state, tag }: { state: ChipState; tag: string }) {
  const rows = state === "idle" ? ROWS.slice(0, 2) : state === "recorded" ? ROWS.slice(0, 4) : ROWS;
  const cls = state === "recorded" ? "rec" : state === "qday" ? "red" : state === "vault" ? "lock" : "";
  return (
    <div className={`ledger ${cls}`}>
      <div className="top"><span>0x7a3F…c41E</span><b className="chip" style={{ height: 22 }}>{tag}</b></div>
      <div className="amt">{state === "vault" ? <span className="scr">{scr(10, 3)}</span> : "412.80 HYPE"}</div>
      {rows.map(([a, b], i) => (
        <div className="row" key={i}>
          <span>{state === "vault" ? <span className="scr">{scr(a.length, i + 1)}</span> : a}</span>
          {state !== "idle" && <em>{state === "vault" && i === rows.length - 1 ? "🔒" : b}</em>}
        </div>
      ))}
    </div>
  );
}
