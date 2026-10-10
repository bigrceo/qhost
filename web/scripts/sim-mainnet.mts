// Simulate a one-signature launch against the DEPLOYED launcher on mainnet (eth_call, nothing is sent).
import { createPublicClient, http, fallback, parseEther } from "viem";
import fs from "node:fs";
import { hopsToAsset } from "../src/lib/route";
import data from "../src/lib/pair-assets.json";
const abi = JSON.parse(fs.readFileSync(process.env.ABI ?? "../contracts/abi/QLauncher.json", "utf8"));
const L = process.argv[2] as `0x${string}`; const who = "0x000000000000000000000000000000000000bEEF";
const c = createPublicClient({ transport: fallback([http("https://rpc.mainnet.chain.robinhood.com"), http("https://robinhood-rpc.publicnode.com")]) });
let ok = 0, bad = 0;
for (const a of (data as any).assets) {
  const ethIn = parseEther((10 / (data as any).ethUsd).toFixed(8));
  try { const r = await c.simulateContract({ address: L, abi, functionName: "launch", args: [{ name: "Sim", symbol: "SIM", logoURI: "", pairAsset: a.address, feePips: 20_000, minAsset: 0n }, hopsToAsset(a.address) as any], value: ethIn, account: who, stateOverride: [{ address: who, balance: parseEther("1") }] });
    console.log(a.symbol.padEnd(6), "OK tokens out", (Number((r.result as any)[2]) / 1e18).toFixed(0)); ok++; }
  catch (e: any) { console.log(a.symbol.padEnd(6), "FAIL", (e.shortMessage || e.message).split("\n")[0].slice(0, 90)); bad++; }
}
console.log("ok", ok, "failed", bad);
