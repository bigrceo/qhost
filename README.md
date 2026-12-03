# qHOST

Vaults that open with a hash-based signature instead of an elliptic-curve key. Site: https://qhost.world

A vault is a contract balance keyed by the hash of a Winternitz one-time public key. Withdrawing means revealing points on 34 keccak-256 hash chains; the contract finishes the chains and compares the result with the vault id. There is no private key in the usual sense and no curve for Shor's algorithm to work on.

## What is in this repo

| Path | What |
| --- | --- |
| `contracts/src/WOTS.sol` | Winternitz one-time signature verification, w = 256, 34 chains of 24 bytes, keccak-256 only |
| `contracts/src/QVault.sol` | Vaults for the native coin and ERC-20s, one signature per key, leftovers roll to a fresh key |
| `contracts/src/QIdentity.sol` | 32 one-time keys per token under a depth-5 Merkle root |
| `contracts/src/QBunker.sol` | Canary plus pre-armed evacuation of approved ERC-20s into a vault |
| `contracts/src/QLauncher*.sol` | One-signature coin launch on Robinhood Chain |
| `contracts/test` | 23 Foundry tests, plus vectors checked against the TypeScript signer |
| `web` | The site (Next.js on Cloudflare Workers), including the in-browser signer `web/src/lib/wots.ts` |
| `scripts/deploy-elysium.sh` | Deployment and on-chain round trip used on Elysium |

## Deployments

Same deployer, same addresses on both chains. No owner, no upgrade path.

| Contract | Address | Robinhood Chain (4663) | Elysium (99901) |
| --- | --- | --- | --- |
| QVault | `0x8dA9Aba2029d2650b84d9523d6332AE0129A7Cc0` | Oct 2026 | Dec 3, 2026 |
| QIdentity | `0x35349769D7f01ca5976AD6C1B34A2d2Fc9A78C44` | Oct 2026 | Dec 3, 2026 |
| QBunker | `0x1e66A6B2d4c6EA759895316f53bE68202C5e055E` | Oct 2026 | Dec 3, 2026 |

Proof on Elysium: [deposit](https://elysium.kinetiq.xyz/explorer/tx/0x2efd158097afe97846c10db7c861c5c198c88c8a94121e36ed6f9c12cca977fa), then [withdrawal with an 816-byte hash signature](https://elysium.kinetiq.xyz/explorer/tx/0x8a34e9bf83dffaa9b0e11fb26526dd6dbe98305d02bb30eea4cfaec21af32c42).

## Run the tests

```sh
cd contracts
forge test -vv
```

## Limits

- This is a plain Winternitz scheme, not WOTS+, XMSS (RFC 8391) or SLH-DSA (FIPS 205). It has no per-step tweaks and does not inherit those standards' proofs.
- No external audit.
- A vault protects what is inside it. Tokens in a normal wallet, and the chain itself, still rely on classical signatures.
- The vault key lives in the user's browser. Lose the backup and the funds are gone.
- On Robinhood Chain the QVault and QIdentity sources are verified on the explorer; QBunker and the launchers are not yet. On Elysium all three are verified.

MIT licence for the contracts (see SPDX headers).
