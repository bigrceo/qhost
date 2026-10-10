# qOMPUTE contracts

Quantum-resistant launchpad primitives for **Robinhood Chain** (chainId 4663).
Solidity ^0.8.26, keccak256 only, no OpenZeppelin, Foundry.

| Contract | Role |
| --- | --- |
| `src/WOTS.sol` | Winternitz one-time signature verification (w = 256, 34 chains of 24 bytes). |
| `src/QVault.sol` | Hash-locked vaults for ETH and ERC-20 (tokenized stocks). A vault is a WOTS public-key hash, not an address. |
| `src/QIdentity.sol` | Post-quantum dev identity per coin: 32 WOTS leaves under a depth-5 Merkle root, one signed update per leaf. |
| `src/QBunker.sol` | Auto-bunker: a dead-key ETH canary plus pre-armed, permissionless evacuation of approved ERC-20 into a QVault. |

## Run the tests

```sh
forge build
forge test -vv
forge test --gas-report
```

The reference signer / key generator / Merkle builder lives in `test/Ref.sol`.
Key derivation convention (test + TS only, use a random seed per vault):
`secret_i = keccak256(seed ‖ uint32be(index) ‖ uint8(i))[0..24]`.

### TypeScript reference and vectors

`ts/wots.ts` mirrors the contracts (keygen, sign, verify, identityTree, withdrawDigest, postDigest). It only imports from `viem`.

```sh
npm install          # viem + tsx (dev only)
npm run vectors      # forge writes ts/vectors.json, then ts/check-vectors.mjs asserts TS == Solidity
npm run abi          # abi/*.json + ts/abi.ts (QVaultAbi, QIdentityAbi, QBunkerAbi as const)
```

## Deploy to Robinhood Chain

1. Create a Foundry keystore account once: `cast wallet import qompute --interactive`.
2. Fund a **canary** EOA with a little ETH, then destroy its private key for real. Its balance at deploy time is the baseline.
3. Deploy + verify on Blockscout:

```sh
CANARY=0xYourCanary forge script script/Deploy.s.sol \
  --rpc-url https://rpc.mainnet.chain.robinhood.com \
  --account qompute --broadcast \
  --verify --verifier blockscout --verifier-url https://robinhoodchain.blockscout.com/api/
```

The script deploys `QVault`, `QIdentity`, then `QBunker(canary, qvault)` and prints the three addresses.
Explorer: https://robinhoodchain.blockscout.com

## What is on chain

**WOTS.** A one-time key is 34 random 24-byte secrets. Public key = each secret hashed 255 times; `pkHash` = keccak256 of the 34 concatenated ends (816 bytes). Chain step = first 24 bytes of `keccak256(prev)` over exactly the 24 raw bytes. Signing a 32-byte digest advances chain `i` by the digest byte `m_i`; chains 32 and 33 carry a 16-bit big-endian checksum `Σ(255 - m_i)` so no byte can be bumped without another going backwards. The verifier advances each signature chain `255 - m_i` more times and compares the hash of the ends with `pkHash`. Security rests only on keccak256 preimage resistance: no elliptic curves, nothing Shor can break. **Each key signs exactly once.**

**QVault.** `vaultId = pkHash`. Anyone can `deposit(vaultId)` ETH or `depositToken(vaultId, token, amount)` a standard ERC-20. `withdraw` takes a WOTS signature over `keccak256(abi.encode(chainid, vault, vaultId, token, recipient, amount, nextVaultId))`, pays the recipient, marks the vault `spent`, records `successor[vaultId] = nextVaultId` and rolls the remaining balance of that token plus all ETH into `nextVaultId`. Other ERC-20 balances left in a spent vault are moved by the permissionless `sweep(spentVaultId, token)` to the fixed successor. Deposits to a spent vault revert (chosen over silent forwarding so a depositor never funds a key that can no longer sign). `amount = 0` is a pure key rotation. `nextVaultId` must be non-zero, different from `vaultId` and not already spent.

**QIdentity.** A dev calls `register(token, root)` once with the Merkle root of 32 leaf `pkHash`es (`leaf = keccak256(pkHash)`, `parent = keccak256(left ‖ right)`, index-ordered). `post(token, contentHash, leafIndex, leafPkHash, proof[5], sig)` verifies the WOTS signature over `keccak256(abi.encode(chainid, identity, token, leafIndex, contentHash))`, the Merkle path, and that the leaf is unused, then emits `Update`. 32 signed announcements per coin; `leavesUsed(token)` tells how many are gone.

**QBunker.** `canary` is an EOA whose key was destroyed; it only receives ETH. `canaryDead()` is `canary.balance < baseline` (baseline can only be raised, by anyone, via `refreshBaseline()`). Users `arm(vaultId, tokens)` and approve QBunker for those tokens in their wallet. Once the canary is dead anyone can `fire(user)` / `fireMany(users)`: for each token, `min(balanceOf, allowance)` is pulled and deposited into the user's QVault; a failing token is skipped (`try/catch` around a self-call), not fatal. `bunkerNow(vaultId, tokens)` does the same for `msg.sender` immediately, without the canary condition. ETH is bunkered by calling `QVault.deposit` directly.

## Gas (forge --gas-report, optimizer 1000 runs)

| Call | Median | Max |
| --- | --- | --- |
| `QVault.withdraw` | ~552k | ~661k |
| `QIdentity.post` | ~504k | ~599k |
| `QVault.deposit` | ~49k | |
| `QBunker.fire` (3 tokens) | | ~287k |

WOTS verification is ~34 × (255 − m_i) keccak steps, i.e. about 4.3k hashes on average, which dominates both calls.

## Layout

```
contracts/
  src/        WOTS.sol  QVault.sol  QIdentity.sol  QBunker.sol
  test/       Ref.sol (reference signer)  MockERC20.sol  *.t.sol  Vectors.t.sol
  script/     Deploy.s.sol
  abi/        QVault.json  QIdentity.json  QBunker.json
  ts/         wots.ts  abi.ts  vectors.json  check-vectors.mjs  gen-abi.mjs
```
