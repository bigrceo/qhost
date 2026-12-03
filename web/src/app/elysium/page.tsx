import type { Metadata } from "next";
import Link from "next/link";
import { Scramble } from "@/components/q/Scramble";
import { ElyVault } from "@/components/q/ElyVault";
import { ElyCanary } from "@/components/q/ElyCanary";
import { Coins } from "@/components/q/Coins";
import { CA } from "@/components/q/CA";
import { ELY, ELY_Q, elyAddress, elyTx } from "@/lib/elysium";
import { BOUNTY } from "@/lib/bounty";

export const metadata: Metadata = {
  title: "Elysium",
  description: "qHOST vaults on Elysium: HYPE and ERC-20s behind a Winternitz one-time signature over keccak-256. Contract addresses, proof transactions and the exact scheme.",
};

const P = ({ children }: { children: React.ReactNode }) => <p className="prose" style={{ color: "var(--ink2)", fontSize: 15.5, lineHeight: 1.65, marginTop: 14, maxWidth: "74ch" }}>{children}</p>;

const SPEC: [string, React.ReactNode][] = [
  ["scheme", <>Winternitz one-time signature (W-OTS), Winternitz parameter <code>w = 256</code>: one hash chain per byte of the message.</>],
  ["hash function", <>keccak-256 and nothing else. Each chain step is <code>bytes24(keccak256(prev))</code>: the hash of the 24 raw bytes, truncated to 192 bits.</>],
  ["chains", <>34: 32 for the bytes of the signed digest, 2 for a 16-bit checksum <code>Σ(255 − byte)</code>. Each chain is 255 steps long.</>],
  ["signature", <>34 × 24 = <code>816 bytes</code>, passed as <code>bytes24[34]</code>.</>],
  ["public key", <>keccak-256 of the 34 chain ends (816 bytes in, 32 out). That hash is the <code>vaultId</code>. No address, no curve point.</>],
  ["signed message", <><code>keccak256(abi.encode(chainid, vault, vaultId, token, recipient, amount, nextVaultId))</code>. The recipient and the amount are inside the signature, so a transaction seen in the mempool cannot be redirected.</>],
  ["key use", <>Once. The contract marks the vault <code>spent</code> in the same call and moves what is left to <code>nextVaultId</code>, a fresh key named in the signed message.</>],
  ["security target", <>Forging means inverting keccak-256 truncated to 192 bits: about 2^192 work classically, about 2^96 with Grover&apos;s search. Shor&apos;s algorithm has nothing to attack: there is no discrete log.</>],
  ["dev identity", <>32 one-time keys under a Merkle tree of depth 5 (keccak-256 nodes). One leaf per signed update, each leaf refused twice by the contract.</>],
  ["cost", <>A withdrawal re-hashes about 4,300 chain steps on chain: roughly 600,000 gas.</>],
  ["what it is not", <>Not WOTS+, not XMSS (RFC 8391), not SLH-DSA (FIPS 205). It has no per-step bitmasks or address tweaks, so it does not carry those standards&apos; multi-target bounds. It has 23 passing tests and no external audit.</>],
];

export default function ElysiumPage() {
  const q = ELY_Q;
  const contracts = ([["QVault", q.vault, "holds HYPE and ERC-20s per vault id"], ["QIdentity", q.identity, "Merkle root of 32 one-time keys per token"], ["QBunker", q.bunker, "moves approved ERC-20s into a vault when the canary drops"], ["Canary", q.canary, "wallet with a published public key and no private key"], ["Deployer", q.deployer, "same wallet that deployed on Robinhood Chain on Oct 11"]] as [string, string | undefined, string][]).filter(([, a]) => !!a);
  const proofs = ([["canary funded", q.tx.canaryFund], ["QVault deployed", q.tx.vault], ["QIdentity deployed", q.tx.identity], ["QBunker deployed", q.tx.bunker], [`deposit ${q.proof.amount} HYPE into a vault`, q.tx.deposit], [`withdraw with a hash signature (${Number(q.proof.withdrawGas || 0).toLocaleString("en-US")} gas)`, q.tx.withdraw]] as [string, string][]).filter(([, h]) => !!h);
  return (
    <div className="wrap" style={{ padding: "48px 0 80px" }}>
      <Scramble as="h1" className="h-l" text="Quantum-resistant vaults on Elysium." />
      <p className="lede" style={{ marginTop: 16, maxWidth: "56ch" }}>Put HYPE in a vault that opens with a hash signature, not an elliptic-curve key. Nothing for a quantum computer to derive.</p>
      {q.deployed && <p style={{ marginTop: 18, fontSize: 15, color: "var(--ink2)", lineHeight: 1.9, maxWidth: "70ch" }}>
        Verified contracts: <a className="lk" href={elyAddress(q.vault!)} target="_blank" rel="noreferrer">QVault ↗</a> <a className="lk" href={elyAddress(q.identity!)} target="_blank" rel="noreferrer">QIdentity ↗</a> <a className="lk" href={elyAddress(q.bunker!)} target="_blank" rel="noreferrer">QBunker ↗</a><br />
        Proof on chain, {q.day}: <a className="lk" href={elyTx(q.tx.deposit)} target="_blank" rel="noreferrer">deposit tx ↗</a> <a className="lk" href={elyTx(q.tx.withdraw)} target="_blank" rel="noreferrer">withdrawal with a hash signature ↗</a><br />
        Same addresses as on Robinhood Chain since October. No owner, no upgrade path.
      </p>}
      <div style={{ maxWidth: 760 }}><CA /></div>
      <div style={{ display: "flex", gap: 10, marginTop: 22 }}><a href="#vault" className="btn pri">Open a vault →</a><a href="#scheme" className="btn">How it works</a></div>

      <section id="vault" style={{ marginTop: 56 }}>
        <h2 className="h-m">Open a vault</h2>
        <P>Make a key in your browser, deposit HYPE under its hash, take it back with a hash signature. The wallet you connect only pays gas.</P>
        <div style={{ marginTop: 18, maxWidth: 720 }}><ElyVault /></div>
      </section>

      {contracts.length > 1 && (
        <section id="contracts" style={{ marginTop: 56 }}>
          <h2 className="h-m">Contracts on Elysium</h2>
          <div className="ctab" style={{ marginTop: 16 }}>
            {contracts.map(([n, a, d]) => (
              <a key={n} href={elyAddress(a!)} target="_blank" rel="noreferrer"><b>{n}</b><span>{a} ↗<br /><span style={{ color: "var(--mute)" }}>{d}</span></span></a>
            ))}
          </div>
          {q.deployed && <P>The three contracts sit at the same addresses as on Robinhood Chain, where the same wallet deployed them on October 11, 2026. Same deployer, same nonces, same bytecode for QVault and QIdentity.</P>}
        </section>
      )}

      {proofs.length > 0 && (
        <section id="proof" style={{ marginTop: 56 }}>
          <h2 className="h-m">Proof, on chain</h2>
          <P>One full round trip on Elysium mainnet, {q.day}: HYPE goes into a vault, then comes out with an 816-byte hash signature. The vault is marked spent and a replay of the same signature is {q.proof.replay || "rejected"}.</P>
          <div className="ctab" style={{ marginTop: 16 }}>
            {proofs.map(([n, h]) => <a key={h} href={elyTx(h)} target="_blank" rel="noreferrer"><b style={{ gridColumn: "1 / -1" }}>{n}</b><span style={{ gridColumn: "1 / -1" }}>{h} ↗</span></a>)}
          </div>
        </section>
      )}

      <section id="scheme" style={{ marginTop: 56 }}>
        <h2 className="h-m">The scheme, exactly</h2>
        <div className="spec" style={{ marginTop: 16 }}>{SPEC.map(([k, v]) => <div key={k}><b>{k}</b><span>{v}</span></div>)}</div>
      </section>

      <section id="scope" style={{ marginTop: 56 }}>
        <h2 className="h-m">What it protects, and what it does not</h2>
        <div className="yn" style={{ marginTop: 16 }}>
          <div className="panel" style={{ padding: 22 }}>
            <div className="label" style={{ color: "var(--ice)" }}>behind a hash</div>
            <ul>
              <li>HYPE and ERC-20 balances held in QVault. They move only with a valid one-time hash signature for that vault id.</li>
              <li>Where a withdrawal goes: recipient, token and amount are part of the signed message.</li>
              <li>Dev updates posted through QIdentity: each one is checked against the Merkle root with hashes only.</li>
            </ul>
          </div>
          <div className="panel" style={{ padding: 22 }}>
            <div className="label" style={{ color: "var(--a)" }}>not protected</div>
            <ul>
              <li>$QHOST itself, and any token in a normal wallet. They sit behind secp256k1 like everything else on an EVM chain.</li>
              <li>Elysium. Its sequencer, its bridge and Hyperliquid&apos;s validators sign with classical keys. If those fall, no contract on the chain is safe, ours included.</li>
              <li>The wallet that pays your gas. It cannot open a vault, but it is an ordinary key.</li>
              <li>The vault key in your browser. Malware, a wiped browser or a lost backup lose the funds. There is no reset.</li>
              <li>An ERC-20 whose own contract has an admin or an upgrade key: its issuer can still move it inside the vault contract.</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="canary" style={{ marginTop: 56 }}>
        <h2 className="h-m">The canary</h2>
        <P>The canary on Elysium is <code>{BOUNTY.address}</code>. Its public key is published, so a quantum computer has something to attack. Nobody ever chose a private key for it: the x coordinate of the public key is the keccak-256 of the sentence &ldquo;{BOUNTY.seed} {BOUNTY.counter}&rdquo;, which anyone can recompute.</P>
        <P>QBunker stored the canary&apos;s balance when it was deployed. Balances only go down when the owner signs, so if it ever drops, someone derived a private key from a public one, and anyone can then call <code>fire(user)</code> to move that user&apos;s approved ERC-20s into the vault they chose. The HYPE on the canary is also a bounty: whoever breaks the key keeps it.</P>
        <div style={{ marginTop: 16, maxWidth: 720 }}><ElyCanary /></div>
        <P>On Elysium, arming is done by calling <code>arm(vaultId, tokens)</code> on QBunker and approving it for those tokens. The form on the Bunker page talks to Robinhood Chain only.</P>
      </section>

      <section id="verify" style={{ marginTop: 56 }}>
        <h2 className="h-m">Check it yourself</h2>
        <P>Everything above can be read from the chain without trusting this site.</P>
        <pre className="panel2 mono" style={{ padding: 18, fontSize: 12, lineHeight: 1.7, overflowX: "auto", marginTop: 14, color: "var(--ink2)" }}>{`RPC=${ELY.rpc}
cast chain-id --rpc-url $RPC                                   # ${ELY.id}
cast call ${q.vault ?? "<QVault>"} "spent(bytes32)(bool)" ${q.proof.vaultId || "<vaultId>"} --rpc-url $RPC
cast call ${q.bunker ?? "<QBunker>"} "canaryDead()(bool)" --rpc-url $RPC
cast call ${q.bunker ?? "<QBunker>"} "baseline()(uint256)" --rpc-url $RPC
cast balance ${BOUNTY.address} --rpc-url $RPC`}</pre>
      </section>

      <section id="coin" style={{ marginTop: 56 }}>
        <h2 className="h-m" style={{ fontSize: 22 }}>Older $QHOST tokens</h2>
        <div style={{ marginTop: 14 }}><Coins /></div>
      </section>

      <div style={{ display: "flex", gap: 10, marginTop: 40 }}><Link href="/tech" className="btn">Full write-up →</Link><Link href="/updates" className="btn">Ship log</Link></div>
    </div>
  );
}
