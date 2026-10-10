import { NextResponse } from "next/server";
import { createPublicClient, http, formatEther, parseAbiItem } from "viem";
import { CHAIN } from "@/lib/chain";
import { Q } from "@/lib/qchain";
import { QBunkerAbi } from "@/lib/qabi";
import { kvJson, kvSet } from "@/lib/kv";

export const revalidate = 0;
const DEPOSIT = parseAbiItem("event Deposit(bytes32 indexed vaultId, address indexed token, address indexed from, uint256 amount)");

export async function GET() {
  if (!Q.vault) return NextResponse.json({ vaults: 0, eth: 0, armed: 0, configured: false });
  const client = createPublicClient({ transport: http(CHAIN.rpcUrl) });
  const cached = await kvJson<{ at: number; vaults: number; eth: number; armed: number } | null>("vaults:stats", null);
  if (cached && Date.now() - cached.at < 30_000) return NextResponse.json({ ...cached, configured: true });
  const [eth, logs, armed] = await Promise.all([
    client.getBalance({ address: Q.vault }),
    client.getLogs({ address: Q.vault, event: DEPOSIT, fromBlock: Q.deployBlock, toBlock: "latest" }).catch(() => []),
    Q.bunker ? client.readContract({ address: Q.bunker, abi: QBunkerAbi, functionName: "armedCount" }).catch(() => 0n) : Promise.resolve(0n),
  ]);
  const vaults = new Set(logs.map((l) => l.args.vaultId)).size;
  const out = { at: Date.now(), vaults, eth: Number(formatEther(eth)), armed: Number(armed) };
  await kvSet("vaults:stats", out);
  return NextResponse.json({ ...out, configured: true });
}
