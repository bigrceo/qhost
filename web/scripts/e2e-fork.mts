// End-to-end launch on a local fork: ETH -> stock swap, approve, create. Mirrors the launch page exactly.
import { createPublicClient, createWalletClient, http, parseEther, parseUnits, decodeEventLog, defineChain } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hopsToAsset } from "../src/lib/route";
import { KaratRouterAbi, KaratLaunchpadAbi, KaratTokenAbi } from "../src/lib/abi";
import data from "../src/lib/pair-assets.json";
const chain = defineChain({ id: 4663, name: "fork", nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } } });
const acct = privateKeyToAccount("0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80");
const pub = createPublicClient({ chain, transport: http() }); const w = createWalletClient({ chain, transport: http(), account: acct });
const router = "0x5b03ca37137feb729a9e4427c5683998b4ab09e3", pad = "0xd57759fc069ff9f8901042e3df8f13708c0d9e6f";
const syms = process.argv.slice(2).length ? process.argv.slice(2) : ["GLD", "NVDA", "SPY", "META"];
for (const usd of [10]) for (const sym of syms) {
  const a = (data as any).assets.find((x: any) => x.symbol === sym); const ethUsd = (data as any).ethUsd;
  try {
    const target = parseUnits((usd / a.priceUsd).toFixed(8), a.decimals);
    const ethIn = parseEther(((usd * 1.12) / ethUsd).toFixed(8));
    let h = await w.writeContract({ address: router, abi: KaratRouterAbi, functionName: "swapExactInput", args: [hopsToAsset(a.address) as any, ethIn, 0n, acct.address], value: ethIn });
    await pub.waitForTransactionReceipt({ hash: h });
    const got = await pub.readContract({ address: a.address, abi: KaratTokenAbi, functionName: "balanceOf", args: [acct.address] });
    const buy = got < target ? got : target;
    h = await w.writeContract({ address: a.address, abi: KaratTokenAbi, functionName: "approve", args: [pad, buy] }); await pub.waitForTransactionReceipt({ hash: h });
    h = await w.writeContract({ address: pad, abi: KaratLaunchpadAbi, functionName: "create", args: ["E2E " + sym, "E2E" + sym.slice(0, 4), "https://qhost.world/i/x.png", a.address, 20_000, 100_000, buy] });
    const rc = await pub.waitForTransactionReceipt({ hash: h });
    let token = ""; for (const l of rc.logs) { try { const ev = decodeEventLog({ abi: KaratLaunchpadAbi, data: l.data, topics: l.topics }); if (ev.eventName === "Launched") token = (ev.args as any).token; } catch {} }
    const bal = await pub.readContract({ address: token as any, abi: KaratTokenAbi, functionName: "balanceOf", args: [acct.address] });
    console.log(sym.padEnd(6), "OK  token", token, "creator got", (Number(bal) / 1e18).toFixed(0), "tokens for", (Number(buy) / 10 ** a.decimals).toFixed(5), sym, "gas", rc.gasUsed.toString());
  } catch (e: any) { console.log(sym.padEnd(6), "FAIL", (e.shortMessage || e.message).split("\n")[0].slice(0, 160), e.cause?.data?.errorName ?? ""); }
}
