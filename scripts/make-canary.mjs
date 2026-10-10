// Makes the canary: a fresh secp256k1 key, prints ONLY the address, and lets the key die with the process.
// Fund the address with a little ETH on Robinhood Chain. If it ever sends, someone derived the key.
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
const pk = generatePrivateKey();
const { address } = privateKeyToAccount(pk);
console.log(address);
// pk is never written, logged or returned. It is gone when this process exits.
