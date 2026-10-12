/** The bounty wallet. Its public key is a point whose x coordinate is a hash of SEED,
 *  so no private key was ever chosen. `scripts/bounty-point.mjs` re-derives all of it. */
export const BOUNTY = {
  seed: "qHOST quantum bounty. nobody has this key.",
  counter: 3,
  publicKey: "0x04423d552a9f0f637528261a2d8f528e0c88af6665d534a2d1737d81f6395b1e884402e16eebff7355189cc43181331df3ca529b731c242ee29660f98ea7ededb6",
  address: "0x4811a2cBbf6EF7bC42A9B7BCd6Ee7dd4887f0715",
} as const;
