// Derives the qHOST bounty wallet: a secp256k1 point whose x is a hash of a public sentence.
// Nobody chose a private key, so nobody has one. Run it and compare with the site.
import { keccak256, toHex, getAddress } from "viem";
import { secp256k1 } from "@noble/curves/secp256k1";

const SEED = "qHOST quantum bounty. nobody has this key.";
const P = secp256k1.CURVE.Fp.ORDER;
for (let i = 0; ; i++) {
  const x = BigInt(keccak256(toHex(`${SEED} ${i}`))) % P;
  try {
    const pt = secp256k1.ProjectivePoint.fromHex("02" + x.toString(16).padStart(64, "0"));
    const pub = pt.toHex(false); // 04 || x || y
    const address = getAddress("0x" + keccak256(`0x${pub.slice(2)}`).slice(-40));
    console.log(JSON.stringify({ seed: SEED, counter: i, publicKey: "0x" + pub, address }, null, 2));
    break;
  } catch { /* x is not on the curve: try the next counter */ }
}
