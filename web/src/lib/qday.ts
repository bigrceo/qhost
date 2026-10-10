/**
 * The q-day clock. A baseline estimate, moved by what the watchtower reads.
 * Each headline is scored by keywords: progress on the machine moves the
 * clock closer (negative days), defense work moves it away.
 */
export const QDAY_BASELINE = Date.UTC(2034, 11, 31, 0, 0, 0); // the watchtower's starting estimate

const CLOSER: [RegExp, number][] = [
  [/\b(shor|rsa-?2048|break(s|ing)? (rsa|ecc|ecdsa|secp256k1|ed25519)|crack(s|ed)? .*key)/i, -3],
  [/\b(logical qubits?|error[- ]correct|fault[- ]tolerant|below threshold|self-correcting|surface code)/i, -2],
  [/\b(\d{3,}|thousand|million)[- ]qubits?/i, -2],
  [/\b(new (record|chip|processor)|willow|majorana|condor|heron|ibm|google quantum|quantinuum|ionq|psiquantum|atom computing|pasqal|rigetti)\b/i, -1],
  [/\b(darpa|pentagon|\$\d+\s?(m|b|million|billion))/i, -1],
];
const AWAY: [RegExp, number][] = [
  [/\b(post-quantum|pqc|quantum[- ]safe|quantum[- ]resistant|lattice|hash-based|slh-dsa|ml-dsa|ml-kem|nist)\b/i, 1],
  [/\b(delay|setback|decoheren|noise|skeptic|hype|overstated|not yet)/i, 1],
];

export function scoreHeadline(title: string): number {
  let d = 0;
  for (const [re, v] of CLOSER) if (re.test(title)) d += v;
  for (const [re, v] of AWAY) if (re.test(title)) d += v;
  return Math.max(-4, Math.min(2, d));
}
