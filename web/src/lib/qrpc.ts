import { createPublicClient, fallback, http } from "viem";
import { CHAIN } from "./chain";

/** Server-side reads: batched JSON-RPC over two endpoints, so one busy RPC never takes a route down. */
const opts = { batch: { wait: 12 }, retryCount: 2, retryDelay: 250, timeout: 12_000 } as const;
export const serverClient = () =>
  createPublicClient({ transport: fallback([http("https://robinhood-rpc.publicnode.com", opts), http(CHAIN.rpcUrl, opts)]) });
