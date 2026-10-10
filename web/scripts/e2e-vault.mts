// Deposit into the DEPLOYED QVault on a fork, then withdraw with a Winternitz signature made by the browser library.
import { createPublicClient, createWalletClient, http, parseEther, defineChain, formatEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { keygen, sign, sigToHex } from "../src/lib/wots";
import { QVaultAbi } from "../src/lib/qabi";
const V = "0x8dA9Aba2029d2650b84d9523d6332AE0129A7Cc0" as const; const ZERO = "0x0000000000000000000000000000000000000000" as const;
const chain = defineChain({ id: 4663, name: "fork", nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } } });
const acct = privateKeyToAccount("0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80");
const pub = createPublicClient({ chain, transport: http() }); const w = createWalletClient({ chain, transport: http(), account: acct });
const seed = crypto.getRandomValues(new Uint8Array(32));
const k0 = keygen(seed, 0), k1 = keygen(seed, 1);
let h = await w.writeContract({ address: V, abi: QVaultAbi, functionName: "deposit", args: [k0.pkHash], value: parseEther("0.5") }); await pub.waitForTransactionReceipt({ hash: h });
console.log("deposited, vault balance", formatEther(await pub.readContract({ address: V, abi: QVaultAbi, functionName: "balance", args: [k0.pkHash, ZERO] })));
const recipient = "0x00000000000000000000000000000000000000A1" as const; const amount = parseEther("0.2");
const digest = await pub.readContract({ address: V, abi: QVaultAbi, functionName: "withdrawDigest", args: [k0.pkHash, ZERO, recipient, amount, k1.pkHash] });
const sig = sigToHex(sign(k0.secrets, digest)) as any;
h = await w.writeContract({ address: V, abi: QVaultAbi, functionName: "withdraw", args: [k0.pkHash, ZERO, recipient, amount, k1.pkHash, sig] }); const rc = await pub.waitForTransactionReceipt({ hash: h });
console.log("withdraw status", rc.status, "gas", rc.gasUsed.toString());
console.log("recipient got", formatEther(await pub.getBalance({ address: recipient })), "| rolled to next vault", formatEther(await pub.readContract({ address: V, abi: QVaultAbi, functionName: "balance", args: [k1.pkHash, ZERO] })), "| old vault spent", await pub.readContract({ address: V, abi: QVaultAbi, functionName: "spent", args: [k0.pkHash] }));
// replay and forgery must fail
try { await pub.simulateContract({ address: V, abi: QVaultAbi, functionName: "withdraw", args: [k0.pkHash, ZERO, recipient, amount, k1.pkHash, sig], account: acct.address }); console.log("REPLAY ACCEPTED (bad)"); } catch { console.log("replay rejected"); }
const d2 = await pub.readContract({ address: V, abi: QVaultAbi, functionName: "withdrawDigest", args: [k1.pkHash, ZERO, acct.address, parseEther("0.3"), keygen(seed, 2).pkHash] });
try { await pub.simulateContract({ address: V, abi: QVaultAbi, functionName: "withdraw", args: [k1.pkHash, ZERO, acct.address, parseEther("0.3"), keygen(seed, 2).pkHash, sigToHex(sign(k0.secrets, d2)) as any], account: acct.address }); console.log("WRONG KEY ACCEPTED (bad)"); } catch { console.log("wrong key rejected"); }
