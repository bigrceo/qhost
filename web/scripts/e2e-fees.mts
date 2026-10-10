// Fork test of the fee stream: launch through V2, trade the coin, collect, and check who got what.
import { createPublicClient, createWalletClient, http, parseEther, decodeEventLog, defineChain } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import fs from "node:fs";
import { hopsToAsset, buyPath, sellPath } from "../src/lib/route";
import { KaratTokenAbi, KaratRouterAbi, KaratLaunchpadAbi } from "../src/lib/abi";
import data from "../src/lib/pair-assets.json";
const abi = JSON.parse(fs.readFileSync("../contracts/abi/QLauncherV2.json", "utf8"));
const L = fs.readFileSync("/tmp/qlv2.addr", "utf8").trim() as `0x${string}`;
const router = "0x5b03ca37137feb729a9e4427c5683998b4ab09e3", pad = "0xd57759fc069ff9f8901042e3df8f13708c0d9e6f", hook = "0x78af3e194cbfb6e04c35d7247685becd47ab20c0";
const HOUSE = process.env.HOUSE ?? "0x00000000000000000000000000000000000000B0";
const chain = defineChain({ id: 4663, name: "fork", nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } } });
const dev = privateKeyToAccount("0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d");
const trader = privateKeyToAccount("0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a");
const pub = createPublicClient({ chain, transport: http() });
const wd = createWalletClient({ chain, transport: http(), account: dev }), wt = createWalletClient({ chain, transport: http(), account: trader });
const a = (data as any).assets.find((x: any) => x.symbol === (process.argv[2] ?? "SPY")); const bal = (t: string, who: string) => pub.readContract({ address: t as any, abi: KaratTokenAbi, functionName: "balanceOf", args: [who as any] });
let h = await wd.writeContract({ address: L, abi, functionName: "launch", args: [{ name: "Fee Coin", symbol: "FEE", logoURI: "", pairAsset: a.address, feePips: 20_000, minAsset: 0n }, hopsToAsset(a.address) as any], value: parseEther((10 / (data as any).ethUsd).toFixed(8)) });
let rc = await pub.waitForTransactionReceipt({ hash: h }); let token = "" as `0x${string}`;
for (const l of rc.logs) { try { const ev: any = decodeEventLog({ abi, data: l.data, topics: l.topics }); if (ev.eventName === "Launched") token = ev.args.token; } catch {} }
console.log("launched", token, "dev holds", (Number(await bal(token, dev.address)) / 1e18).toFixed(0));
// let the launch-tax window pass, then trade
await pub.request({ method: "evm_increaseTime" as any, params: [600] as any }); await pub.request({ method: "evm_mine" as any, params: [] as any });
const tokenIs0 = token.toLowerCase() < a.address.toLowerCase();
for (let i = 0; i < 6; i++) { h = await wt.writeContract({ address: router, abi: KaratRouterAbi, functionName: "swapExactInput", args: [buyPath(token, a.address, tokenIs0, hook) as any, parseEther("0.01"), 0n, trader.address], value: parseEther("0.01") }); await pub.waitForTransactionReceipt({ hash: h }); }
const d0 = await bal(a.address, dev.address), h0 = await bal(a.address, HOUSE), k0 = await bal(a.address, token);
h = await wt.writeContract({ address: L, abi, functionName: "collect", args: [token] }); rc = await pub.waitForTransactionReceipt({ hash: h });
const d1 = await bal(a.address, dev.address), h1 = await bal(a.address, HOUSE), k1 = await bal(a.address, token);
const f = (n: bigint) => "$" + ((Number(n) / 10 ** a.decimals) * a.priceUsd).toFixed(4);
const toDev = d1 - d0, toHouse = h1 - h0, toHolders = k1 - k0; const creator = toDev + toHouse;
console.log("collect status", rc.status, "gas", rc.gasUsed.toString());
console.log("to dev", f(toDev), "| to house", f(toHouse), "| to holders", f(toHolders), "| dust left in launcher", (await bal(a.address, L)).toString());
console.log("creator share of (creator+holders):", ((Number(creator) / Number(creator + toHolders)) * 100).toFixed(1) + "% (expected 15/70 = 21.4%)", "| dev half:", ((Number(toDev) / Number(creator)) * 100).toFixed(1) + "%");
// a direct collect on the launchpad must not strand money: it lands in the launcher and the next collect sweeps it to the house
for (let i = 0; i < 3; i++) { h = await wt.writeContract({ address: router, abi: KaratRouterAbi, functionName: "swapExactInput", args: [buyPath(token, a.address, tokenIs0, hook) as any, parseEther("0.01"), 0n, trader.address], value: parseEther("0.01") }); await pub.waitForTransactionReceipt({ hash: h }); }
const pid = await pub.readContract({ address: pad, abi: KaratLaunchpadAbi, functionName: "poolIdOf", args: [token] });
h = await wt.writeContract({ address: pad, abi: KaratLaunchpadAbi, functionName: "collectPoolFees", args: [pid] }); await pub.waitForTransactionReceipt({ hash: h });
const stray = await bal(a.address, L); h = await wt.writeContract({ address: L, abi, functionName: "collect", args: [token] }); await pub.waitForTransactionReceipt({ hash: h });
console.log("stray after direct collect", f(stray), "→ house now", f((await bal(a.address, HOUSE)) - h1), "| launcher left", (await bal(a.address, L)).toString());
