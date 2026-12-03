"use client";
/**
 * The browser keyring. One 32-byte seed per browser, kept in localStorage,
 * never sent anywhere. Vault keys and identity trees are derived from it:
 *   vault key n   = keygen(seed, n)            (one key, one signature)
 *   identity tree = identityTree(keccak(seed ‖ "identity" ‖ token))
 * Lose the backup and nobody, including us, can open the vault.
 */
import { keccak256, bytesToHex, hexToBytes, type Hex } from "viem";
import { keygen, identityTree, sign, sigToHex, type Secrets } from "./wots";

const KEY = "qhost:keyring:v1";
export type Keyring = { seed: Hex; nextVault: number; vaults: VaultRec[]; identities: Record<string, { seed: Hex; used: number[] }> };
/** `chain` is set for vaults opened on another chain than Robinhood (Elysium = 99901). A one-time key must never sign on two chains. */
export type VaultRec = { index: number; vaultId: Hex; label?: string; createdAt: number; spent?: boolean; successorIndex?: number; chain?: number };

const rand = (n: number) => { const b = new Uint8Array(n); crypto.getRandomValues(b); return b; };

export function loadKeyring(): Keyring | null {
  if (typeof window === "undefined") return null;
  try { const s = localStorage.getItem(KEY); return s ? (JSON.parse(s) as Keyring) : null; } catch { return null; }
}
export function saveKeyring(k: Keyring) { localStorage.setItem(KEY, JSON.stringify(k)); window.dispatchEvent(new Event("qhost:keyring")); }
export function ensureKeyring(): Keyring {
  const k = loadKeyring();
  if (k) return k;
  const fresh: Keyring = { seed: bytesToHex(rand(32)), nextVault: 0, vaults: [], identities: {} };
  saveKeyring(fresh);
  return fresh;
}
export function hasKeyring() { return !!loadKeyring(); }

export function vaultSecrets(k: Keyring, index: number): { secrets: Secrets; pkHash: Hex } {
  return keygen(hexToBytes(k.seed), index);
}
/** Mint a fresh vault id (a fresh WOTS key). Nothing goes on chain until a deposit. */
export function newVault(k: Keyring, label?: string, chain?: number): VaultRec {
  const index = k.nextVault;
  const { pkHash } = vaultSecrets(k, index);
  const rec: VaultRec = { index, vaultId: pkHash, label, createdAt: Date.now(), ...(chain ? { chain } : {}) };
  k.vaults.push(rec); k.nextVault = index + 1; saveKeyring(k);
  return rec;
}
export function signWithdraw(k: Keyring, index: number, digest: Hex): Hex[] {
  const { secrets } = vaultSecrets(k, index);
  return sigToHex(sign(secrets, digest));
}
export function markSpent(k: Keyring, index: number, successorIndex: number) {
  const v = k.vaults.find((x) => x.index === index); if (v) { v.spent = true; v.successorIndex = successorIndex; }
  saveKeyring(k);
}

/** Identity tree for a coin, derived from the keyring seed + token address. */
export function identityFor(k: Keyring, token: string) {
  const key = token.toLowerCase();
  let rec = k.identities[key];
  if (!rec) {
    const seed = keccak256(new Uint8Array([...hexToBytes(k.seed), ...new TextEncoder().encode("identity:" + key)]));
    rec = { seed, used: [] }; k.identities[key] = rec; saveKeyring(k);
  }
  return { tree: identityTree(hexToBytes(rec.seed)), used: rec.used, markUsed: (i: number) => { rec!.used.push(i); saveKeyring(k); } };
}
/** A pre-launch identity: the token address isn't known yet, so key it by a nonce the launcher keeps. */
export function identityDraft(k: Keyring, nonce: string) { return identityFor(k, "draft:" + nonce); }
export function adoptDraft(k: Keyring, nonce: string, token: string) {
  const d = k.identities["draft:" + nonce]; if (!d) return;
  k.identities[token.toLowerCase()] = d; delete k.identities["draft:" + nonce]; saveKeyring(k);
}

export function exportBackup(k: Keyring) { return JSON.stringify({ v: 1, ...k }, null, 2); }
export function importBackup(text: string): Keyring {
  const j = JSON.parse(text) as Keyring & { v?: number };
  if (!/^0x[0-9a-f]{64}$/i.test(j.seed)) throw new Error("not a qHOST vault backup.");
  const k: Keyring = { seed: j.seed, nextVault: j.nextVault ?? 0, vaults: j.vaults ?? [], identities: j.identities ?? {} };
  saveKeyring(k); return k;
}
