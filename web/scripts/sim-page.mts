// Reproduce EXACTLY what the launch page sends (same value, same minAsset), against mainnet, for every preset and asset.
import { createPublicClient, http, fallback, parseEther, parseUnits } from "viem";
import fs from "node:fs";
import { hopsToAsset } from "../src/lib/route";
import data from "../src/lib/pair-assets.json";
const abi = JSON.parse(fs.readFileSync("../contracts/abi/QLauncherV2.json", "utf8"));
const L = "0x6f9Cd0A1D1A607025cEE0D92aD32D296753e1DF5" as const; const who = "0x000000000000000000000000000000000000bEEF";
const c = createPublicClient({ transport: fallback([http("https://rpc.mainnet.chain.robinhood.com"), http("https://robinhood-rpc.publicnode.com")]) });
const ETH_USD = (data as any).ethUsd; console.log("scan ethUsd", ETH_USD, "scannedAt", (data as any).scannedAt);
const syms = process.argv.slice(2).length ? process.argv.slice(2) : ["SPY"];
for (const a of (data as any).assets.filter((x: any) => syms.includes(x.symbol) || syms[0] === "ALL")) for (const usd of [5, 10, 25, 40]) {
  const ethIn = parseEther((usd / ETH_USD).toFixed(8)); const target = parseUnits((usd / a.priceUsd).toFixed(8), a.decimals); const minAsset = (target * 70n) / 100n;
  let line = `${a.symbol.padEnd(6)} $${String(usd).padEnd(3)}`;
  try { const r = await c.simulateContract({ address: L, abi, functionName: "launch", args: [{ name: "Sim Coin", symbol: "SIM", logoURI: "", pairAsset: a.address, feePips: 20_000, minAsset }, hopsToAsset(a.address) as any], value: ethIn, account: who, stateOverride: [{ address: who, balance: parseEther("1") }] }); line += " OK"; }
  catch (e: any) { line += " FAIL " + (e.shortMessage || e.message).split("\n")[0].slice(0, 100); 
    try { const r2 = await c.simulateContract({ address: L, abi, functionName: "launch", args: [{ name: "Sim Coin", symbol: "SIM", logoURI: "", pairAsset: a.address, feePips: 20_000, minAsset: 0n }, hopsToAsset(a.address) as any], value: ethIn, account: who, stateOverride: [{ address: who, balance: parseEther("1") }] }); line += ` | with minAsset=0: OK (so the slippage floor is what blocks)`; } catch (e2: any) { line += " | minAsset=0 also fails: " + (e2.shortMessage || "").slice(0, 60); } }
  console.log(line);
}
