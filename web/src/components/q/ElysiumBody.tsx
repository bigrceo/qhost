import Link from "next/link";
import { Scramble } from "@/components/q/Scramble";
import { QubitChip } from "@/components/q/QubitChip";
import { ElyVault } from "@/components/q/ElyVault";
import { ELY, ELY_Q, elyAddress, elyTx } from "@/lib/elysium";
import { BOUNTY } from "@/lib/bounty";
import BUYBACKS from "@/lib/buybacks.json";

type Buyback = { day: string; tx: string; note?: string };

const SPEC: [string, React.ReactNode][] = [
  ["Scheme", <>Winternitz one-time signature, parameter <code>w = 256</code>: one hash chain per byte of the message.</>],
  ["Hash function", <>keccak-256 and nothing else. Each step is the hash of 24 raw bytes, truncated to 192 bits.</>],
  ["Chains", <>34: 32 for the bytes of the signed digest, 2 for a 16-bit checksum. Each chain is 255 steps long.</>],
  ["Signature", <>34 × 24 = 816 bytes.</>],
  ["Public key", <>keccak-256 of the 34 chain ends. That hash is the vault id. No address, no curve point.</>],
  ["Signed message", <>chain id, contract, vault id, token, recipient, amount and the next vault. A transaction seen in the mempool cannot be redirected.</>],
  ["Key use", <>Once. The contract marks the vault spent in the same call and rolls what is left to a fresh key.</>],
  ["Security target", <>Forging means inverting keccak-256 truncated to 192 bits: about 2^192 work classically, about 2^96 with Grover. Shor has nothing to attack.</>],
  ["Cost", <>A withdrawal re-hashes about 4,300 chain steps on chain: roughly 520,000 to 600,000 gas.</>],
  ["What it is not", <>Not WOTS+, not XMSS (RFC 8391), not SLH-DSA (FIPS 205). No per-step tweaks, so it does not carry those standards&apos; proofs. 23 passing tests, no external audit.</>],
];
const P = ({ children }: { children: React.ReactNode }) => <p className="lede" style={{ marginTop: 16, fontSize: 16.5, maxWidth: "62ch" }}>{children}</p>;

export function ElysiumBody() {
  const q = ELY_Q;
  const proofs = ([["HYPE goes in under a hash", `${q.proof.amount} HYPE deposited to a vault id`, q.tx.deposit], ["It comes out with a hash signature", `816 bytes, ${Number(q.proof.withdrawGas || 0).toLocaleString("en-US")} gas, key spent`, q.tx.withdraw], ["The canary is funded", `${q.canaryHype} HYPE at a wallet with no private key`, q.tx.canaryFund]] as [string, string, string][]).filter((x) => !!x[2]);
  const contracts = ([["QVault", q.vault, "holds HYPE and ERC-20s per vault id"], ["QIdentity", q.identity, "32 one-time keys per token, under a Merkle root"], ["QBunker", q.bunker, "moves approved tokens into a vault when the canary drops"], ["Canary", q.canary, "published public key, no private key"], ["Deployer", q.deployer, "the wallet that deployed on Robinhood Chain in October"]] as [string, string | undefined, string][]).filter((x) => !!x[1]);
  return (
    <>
      <section className="sec" id="vault" style={{ borderTop: "1px solid var(--line)" }}>
        <div className="wrap" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 48, alignItems: "center" }}>
          <div>
            <Scramble as="h2" className="h-l" text="open a vault." />
            <P>Make a key in your browser, deposit HYPE under its hash, take it back with a hash signature. The wallet you connect only pays gas.</P>
            <div style={{ marginTop: 24 }}><ElyVault /></div>
          </div>
          <div style={{ maxWidth: 400, justifySelf: "center", width: "100%" }}><QubitChip state="vault" /></div>
        </div>
      </section>

      {proofs.length > 0 && (
        <section className="sec" id="proof" style={{ background: "#00000080", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)" }}>
          <div className="wrap">
            <div className="sec-head"><Scramble as="h2" className="h-l" text="proof, on chain." /><span className="more">Elysium mainnet · {q.day}</span></div>
            <div>
              {proofs.map(([t, d, h], i) => (
                <a key={h} href={elyTx(h)} target="_blank" rel="noreferrer" className="prow">
                  <span className="pn">{i + 1}</span>
                  <span><b>{t}</b><em>{d}</em></span>
                  <span className="ph">{h.slice(0, 10)}…{h.slice(-8)} ↗</span>
                </a>
              ))}
            </div>
            <P>A replay of the same signature is rejected. The three contracts sit at the same addresses as on Robinhood Chain, where the same wallet deployed them in October.</P>
            <div id="contracts" className="ctab" style={{ marginTop: 28 }}>
              {contracts.map(([n, a, d]) => <a key={n} href={elyAddress(a!)} target="_blank" rel="noreferrer"><b style={{ fontFamily: "var(--sans)" }}>{n}</b><span>{a} ↗<br /><span style={{ color: "var(--mute)", fontFamily: "var(--sans)" }}>{d}</span></span></a>)}
            </div>
          </div>
        </section>
      )}

      <section className="sec" id="buybacks" style={{ borderBottom: "1px solid var(--line)" }}>
        <div className="wrap">
          <Scramble as="h2" className="h-l" text="buybacks." />
          <P>The creator fees that Montra pays on $Qhost trades are used to buy $Qhost on the market. What is bought goes into a qHOST vault. Every buyback is listed here with its transaction.</P>
          <div className="speclist" style={{ marginTop: 28 }}>
            <div><b>Creator wallet</b><span>The wallet that created the coin on Montra. <a className="lk" style={{ marginLeft: 0 }} href={elyAddress(BUYBACKS.creator)} target="_blank" rel="noreferrer"><code>{BUYBACKS.creator}</code> ↗</a></span></div>
            <div><b>Vault</b><span>{BUYBACKS.vaultId ? <code>{BUYBACKS.vaultId}</code> : "The vault id is published here with the first buyback. Its balance can then be read from QVault by anyone."}</span></div>
            {(BUYBACKS.buybacks as Buyback[]).length === 0
              ? <div><b>Buybacks</b><span>First buyback within 24 hours of launch.</span></div>
              : (BUYBACKS.buybacks as Buyback[]).map((b) => <div key={b.tx}><b>{b.day}</b><span>{b.note ? b.note + " " : ""}<a className="lk" style={{ marginLeft: 0 }} href={elyTx(b.tx)} target="_blank" rel="noreferrer"><code>{b.tx.slice(0, 12)}…{b.tx.slice(-8)}</code> ↗</a></span></div>)}
          </div>
        </div>
      </section>

      <section className="sec" id="scheme">
        <div className="wrap">
          <div className="sec-head"><Scramble as="h2" className="h-l" text="the scheme, exactly." /><Link href="/tech" className="more">the full write-up →</Link></div>
          <div className="speclist">{SPEC.map(([k, v]) => <div key={k}><b>{k}</b><span>{v}</span></div>)}</div>
        </div>
      </section>

      <section className="sec" id="scope" style={{ borderTop: "1px solid var(--line)" }}>
        <div className="wrap">
          <Scramble as="h2" className="h-l" text="what it protects. what it does not." />
          <div className="yn" style={{ marginTop: 36 }}>
            <div>
              <div className="label" style={{ color: "var(--ice)" }}>Behind a hash</div>
              <ul>
                <li>HYPE and ERC-20 balances held in QVault. They move only with a valid one-time hash signature for that vault id.</li>
                <li>Where a withdrawal goes: recipient, token and amount are part of the signed message.</li>
                <li>Dev updates posted through QIdentity, checked against the Merkle root with hashes only.</li>
              </ul>
            </div>
            <div>
              <div className="label" style={{ color: "var(--a)" }}>Not protected</div>
              <ul>
                <li>$QHOST itself, and any token in a normal wallet. They sit behind secp256k1 like everything else on an EVM chain.</li>
                <li>Elysium. Its sequencer, its bridge and Hyperliquid&apos;s validators sign with classical keys. If those fall, no contract on the chain is safe, ours included.</li>
                <li>The wallet that pays your gas. It cannot open a vault, but it is an ordinary key.</li>
                <li>The vault key in your browser. Malware, a wiped browser or a lost backup lose the funds. There is no reset.</li>
                <li>An ERC-20 whose own contract has an admin or an upgrade key.</li>
              </ul>
            </div>
          </div>
          <P>The canary is <a className="lk" style={{ marginLeft: 0 }} href={elyAddress(BOUNTY.address)} target="_blank" rel="noreferrer">{BOUNTY.address.slice(0, 8)}…{BOUNTY.address.slice(-6)} ↗</a> Its public key is published and nobody ever chose a private key for it: the key&apos;s x coordinate is the keccak-256 of the sentence &ldquo;{BOUNTY.seed} {BOUNTY.counter}&rdquo;. If its balance ever drops, someone derived a key, and anyone can fire the armed bunkers. On Elysium, arming is a call to <code>arm(vaultId, tokens)</code> on QBunker.</P>
          <pre id="verify" className="panel2" style={{ padding: 20, fontSize: 12, lineHeight: 1.7, overflowX: "auto", marginTop: 28, color: "var(--ink2)", fontFamily: "var(--mono)" }}>{`# check it yourself
RPC=${ELY.rpc}
cast call ${q.vault ?? "<QVault>"} "spent(bytes32)(bool)" ${q.proof.vaultId || "<vaultId>"} --rpc-url $RPC
cast call ${q.bunker ?? "<QBunker>"} "canaryDead()(bool)" --rpc-url $RPC
cast balance ${BOUNTY.address} --rpc-url $RPC`}</pre>
        </div>
      </section>
    </>
  );
}
