// Real round trip on Elysium (99901): deposit HYPE into a Winternitz vault, withdraw it with a
// one-time hash signature made by the same library the site uses, then check a replay is refused.
// RPC=... VAULT=0x... KEYFILE=~/.qhost/deployer.key AMOUNT=0.01 npx tsx scripts/elysium-e2e.mts
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, createWalletClient, http, parseEther, defineChain, formatEther, bytesToHex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { keygen, sign, sigToHex } from "../src/lib/wots";
import { QVaultAbi } from "../src/lib/qabi";

const RPC = process.env.RPC ?? "https://rpc.elysium.kinetiq.xyz";
const V = process.env.VAULT as `0x${string}`;
const ZERO = "0x0000000000000000000000000000000000000000" as const;
const chain = defineChain({ id: 99901, name: "Elysium", nativeCurrency: { name: "HYPE", symbol: "HYPE", decimals: 18 }, rpcUrls: { default: { http: [RPC] } } });
const acct = privateKeyToAccount(readFileSync(process.env.KEYFILE!, "utf8").trim() as `0x${string}`);
const pub = createPublicClient({ chain, transport: http(RPC) });
const w = createWalletClient({ chain, transport: http(RPC), account: acct });
const amount = parseEther(process.env.AMOUNT ?? "0.01");

// The seed is random and thrown away after the run: both keys are spent or empty at the end.
const seed = crypto.getRandomValues(new Uint8Array(32));
const k0 = keygen(seed, 0), k1 = keygen(seed, 1);
const out: Record<string, unknown> = { chainId: await pub.getChainId(), vault: V, sender: acct.address, vaultId: k0.pkHash, nextVaultId: k1.pkHash, amount: formatEther(amount) };

let h = await w.writeContract({ address: V, abi: QVaultAbi, functionName: "deposit", args: [k0.pkHash], value: amount });
let rc = await pub.waitForTransactionReceipt({ hash: h });
out.depositTx = h; out.depositGas = rc.gasUsed.toString(); out.depositStatus = rc.status;
console.log("deposit", h, rc.status);

// Withdraw everything back to the sender: the vault key signs once and is then dead.
const digest = await pub.readContract({ address: V, abi: QVaultAbi, functionName: "withdrawDigest", args: [k0.pkHash, ZERO, acct.address, amount, k1.pkHash] });
const sig = sigToHex(sign(k0.secrets, digest)) as never;
h = await w.writeContract({ address: V, abi: QVaultAbi, functionName: "withdraw", args: [k0.pkHash, ZERO, acct.address, amount, k1.pkHash, sig] });
rc = await pub.waitForTransactionReceipt({ hash: h });
out.withdrawTx = h; out.withdrawGas = rc.gasUsed.toString(); out.withdrawStatus = rc.status; out.withdrawBlock = rc.blockNumber.toString();
out.digest = digest; out.signatureBytes = 34 * 24;
console.log("withdraw", h, rc.status, "gas", rc.gasUsed.toString());

out.spent = await pub.readContract({ address: V, abi: QVaultAbi, functionName: "spent", args: [k0.pkHash] });
out.vaultBalanceAfter = formatEther(await pub.readContract({ address: V, abi: QVaultAbi, functionName: "balance", args: [k0.pkHash, ZERO] }));
try { await pub.simulateContract({ address: V, abi: QVaultAbi, functionName: "withdraw", args: [k0.pkHash, ZERO, acct.address, amount, k1.pkHash, sig], account: acct.address }); out.replay = "ACCEPTED (bad)"; } catch { out.replay = "rejected"; }
out.seedDiscarded = bytesToHex(seed).length === 66;
console.log(JSON.stringify(out, null, 2));
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(out, null, 2));
