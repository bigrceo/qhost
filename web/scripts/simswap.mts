import { createPublicClient, http, parseEther } from "viem";
import { hopsToAsset } from "../src/lib/route";
import { KaratRouterAbi } from "../src/lib/abi";
import assets from "../src/lib/pair-assets.json";
const c = createPublicClient({ transport: http("https://rpc.mainnet.chain.robinhood.com") });
const router = "0x5b03ca37137feb729a9e4427c5683998b4ab09e3"; const who = "0x000000000000000000000000000000000000bEEF";
const ethUsd = (assets as any).ethUsd; const usd = 10; const ethIn = parseEther((usd / ethUsd).toFixed(8));
for (const a of (assets as any).assets) {
  const path = hopsToAsset(a.address);
  try {
    const r = await c.simulateContract({ address: router, abi: KaratRouterAbi, functionName: "swapExactInput", args: [path as any, ethIn, 0n, who], value: ethIn, account: who, stateOverride: [{ address: who, balance: parseEther("1") }] });
    const out = Number(r.result) / 10 ** a.decimals; console.log(a.symbol.padEnd(6), "hops", path.length, "out", out.toFixed(6), "≈ $" + (out * a.priceUsd).toFixed(2));
  } catch (e: any) { console.log(a.symbol.padEnd(6), "hops", path.length, "FAIL", (e.shortMessage || e.message).slice(0, 80)); }
}
