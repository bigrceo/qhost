// Asserts ts/wots.ts reproduces the Solidity reference (test/Vectors.t.sol).
// Regenerate vectors: forge test --match-test test_WriteVectors
// Run: npx tsx ts/check-vectors.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { hexToBytes, bytesToHex } from "viem";
import { keygen, sign, verify, recoverPkHash, identityTree, withdrawDigest, postDigest, sigToHex } from "./wots.ts";

const here = dirname(fileURLToPath(import.meta.url));
const v = JSON.parse(readFileSync(join(here, "vectors.json"), "utf8"));
const eq = (name, a, b) => {
  if (String(a).toLowerCase() !== String(b).toLowerCase()) {
    console.error(`FAIL ${name}\n  ts : ${a}\n  sol: ${b}`);
    process.exit(1);
  }
  console.log(`ok   ${name}`);
};

const seed = hexToBytes(v.seed);
const k0 = keygen(seed, 0);
eq("pkHash(seed,0)", k0.pkHash, v.pkHash0);
eq("pkHash(seed,7)", keygen(seed, 7).pkHash, v.pkHash7);
eq("pkHash(seed,12345)", keygen(seed, 12345).pkHash, v.pkHash12345);
eq("secrets0", bytesToHex(new Uint8Array(k0.secrets.flatMap((s) => [...s]))), v.secrets0);

const sig = sign(k0.secrets, v.digest);
eq("sig0", bytesToHex(new Uint8Array(sig.flatMap((s) => [...s]))), v.sig0);
eq("recoverPkHash", recoverPkHash(v.digest, sig), v.pkHash0);
eq("verify", verify(k0.pkHash, v.digest, sig), true);
eq("verify wrong digest", verify(k0.pkHash, "0x" + "11".repeat(32), sig), false);
eq("sigToHex length", sigToHex(sig).length, 34);

const t = identityTree(seed);
for (let i = 0; i < 32; i++) eq(`leaf ${i}`, t.leaves[i], v.leaves[i]);
eq("root", t.root, v.root);
const p = t.proof(11);
for (let i = 0; i < 5; i++) eq(`proof11[${i}]`, p[i], v.proof11[i]);

eq(
  "withdrawDigest",
  withdrawDigest({
    chainId: 4663n,
    vault: "0x1111111111111111111111111111111111111111",
    vaultId: v.pkHash0,
    token: "0xaAaAaAaaAaAaAaaAaAAAAAAAAaaaAaAaAaaAaaAa",
    recipient: "0xbBbBBBBbbBBBbbbBbbBbbbbBBbBbbbbBbBbbBBbB",
    amount: 123456789n,
    nextVaultId: keygen(seed, 1).pkHash,
  }),
  v.withdrawDigest,
);
import { keccak256, stringToBytes } from "viem";
eq(
  "postDigest",
  postDigest({
    chainId: 4663n,
    identity: "0x2222222222222222222222222222222222222222",
    token: "0xCcCCccccCCCCcCCCCCCcCcCccCcCCCcCcccccccC",
    leafIndex: 11,
    contentHash: keccak256(stringToBytes("content")),
  }),
  v.postDigest,
);
console.log("\nall vectors match");
