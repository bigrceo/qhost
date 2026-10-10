// One-signature launch on the fork, for every pair asset and every preset.
import { createPublicClient, createWalletClient, http, parseEther, decodeEventLog, defineChain } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import fs from "node:fs";
import { hopsToAsset } from "../src/lib/route";
import { KaratTokenAbi } from "../src/lib/abi";
import data from "../src/lib/pair-assets.json";
const abi = JSON.parse(fs.readFileSync("../contracts/abi/QLauncher.json", "utf8"));
const L = fs.readFileSync("/tmp/qlauncher.addr", "utf8").trim() as `0x${string}`;
const chain = defineChain({ id: 4663, name: "fork", nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } } });
const acct = privateKeyToAccount("0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d");
const pub = createPublicClient({ chain, transport: http() }); const w = createWalletClient({ chain, transport: http(), account: acct });
const ethUsd = (data as any).ethUsd; const usds = (process.env.USD ?? "10").split(",").map(Number);
let ok = 0, bad = 0;
for (const a of (data as any).assets) for (const usd of usds) {
  const ethIn = parseEther((usd / ethUsd).toFixed(8));
  try {
    const before = await pub.getBalance({ address: acct.address });
    const h = await w.writeContract({ address: L, abi, functionName: "launch", args: [{ name: "One Tx " + a.symbol, symbol: "ONE" + a.symbol.slice(0, 4), logoURI: "", pairAsset: a.address, feePips: 20_000, minAsset: 0n }, hopsToAsset(a.address) as any], value: ethIn });
    const rc = await pub.waitForTransactionReceipt({ hash: h });
    let token = ""; for (const l of rc.logs) { try { const ev = decodeEventLog({ abi, data: l.data, topics: l.topics }); if (ev.eventName === "Launched") token = (ev.args as any).token; } catch {} }
    const bal = await pub.readContract({ address: token as any, abi: KaratTokenAbi, functionName: "balanceOf", args: [acct.address] });
    const left = await pub.readContract({ address: a.address, abi: KaratTokenAbi, functionName: "balanceOf", args: [L] });
    console.log(a.symbol.padEnd(6), `$${usd}`.padEnd(4), "OK", token.slice(0, 10), "user got", (Number(bal) / 1e18).toFixed(0).padStart(8), "tokens", ((Number(bal) / 1e27) * 100).toFixed(2) + "% supply", "gas", rc.gasUsed.toString(), "dust in launcher", left.toString()); ok++;
  } catch (e: any) { console.log(a.symbol.padEnd(6), `$${usd}`.padEnd(4), "FAIL", (e.shortMessage || e.message).split("\n")[0].slice(0, 110), e.cause?.data?.errorName ?? e.cause?.cause?.data?.errorName ?? ""); bad++; }
}
console.log("ok", ok, "failed", bad);
