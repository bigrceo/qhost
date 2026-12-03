#!/bin/bash
# Deploy QVault, QIdentity and QBunker on Elysium (99901), prove one vault round trip,
# and write web/src/lib/elysium.json. Run from the repo root. Needs HYPE on the deployer.
#   CANARY_HYPE=0.02 PROOF_HYPE=0.01 scripts/deploy-elysium.sh
set -euo pipefail
RPC=${RPC:-https://rpc.elysium.kinetiq.xyz}
KEYFILE=${KEYFILE:-$HOME/.qhost/deployer.key}
CANARY=0x4811a2cBbf6EF7bC42A9B7BCd6Ee7dd4887f0715   # bounty wallet: published public key, no private key
CANARY_HYPE=${CANARY_HYPE:-0.02}
PROOF_HYPE=${PROOF_HYPE:-0.01}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
D=$(cast wallet address --private-key "$(cat "$KEYFILE")")
[ "$(cast chain-id --rpc-url "$RPC")" = "99901" ] || { echo "not Elysium"; exit 1; }
echo "deployer $D balance $(cast balance "$D" --rpc-url "$RPC" -e) HYPE nonce $(cast nonce "$D" --rpc-url "$RPC")"

# 1. fund the canary first: its balance at deployment becomes QBunker's baseline
FUND=$(cast send "$CANARY" --value "${CANARY_HYPE}ether" --private-key "$(cat "$KEYFILE")" --rpc-url "$RPC" --json | python3 -c "import sys,json;print(json.load(sys.stdin)['transactionHash'])")
echo "canary funded $FUND"

# 2. the three contracts
cd "$ROOT/contracts"
CANARY=$CANARY forge script script/Deploy.s.sol --rpc-url "$RPC" --private-key "$(cat "$KEYFILE")" --broadcast --slow
RUN=broadcast/Deploy.s.sol/99901/run-latest.json
read -r VAULT IDENT BUNKER TXV TXI TXB BLOCK < <(python3 - "$RUN" <<'PY'
import sys,json
r=json.load(open(sys.argv[1])); t={x['contractName']:x for x in r['transactions']}
b=int(r['receipts'][0]['blockNumber'],16)
print(t['QVault']['contractAddress'],t['QIdentity']['contractAddress'],t['QBunker']['contractAddress'],t['QVault']['hash'],t['QIdentity']['hash'],t['QBunker']['hash'],b)
PY
)
echo "QVault $VAULT QIdentity $IDENT QBunker $BUNKER block $BLOCK"

# 3. one real round trip: deposit, withdraw with a Winternitz signature, replay refused
cd "$ROOT/web"
RPC=$RPC VAULT=$VAULT KEYFILE=$KEYFILE AMOUNT=$PROOF_HYPE OUT=/tmp/qhost-ely-proof.json npx tsx scripts/elysium-e2e.mts

python3 - "$VAULT" "$IDENT" "$BUNKER" "$TXV" "$TXI" "$TXB" "$BLOCK" "$FUND" "$CANARY" "$CANARY_HYPE" "$D" <<'PY'
import sys,json,datetime
v,i,b,tv,ti,tb,blk,fund,can,ch,d=sys.argv[1:]
p=json.load(open('/tmp/qhost-ely-proof.json'))
assert p['withdrawStatus']=='success' and p['spent'] is True and p['replay']=='rejected', p
out={"deployed":True,"day":datetime.datetime.utcnow().strftime("%B %-d, %Y"),"deployer":d,"vault":v,"identity":i,"bunker":b,"canary":can,"canaryHype":ch,"deployBlock":blk,"verified":False,
 "tx":{"canaryFund":fund,"vault":tv,"identity":ti,"bunker":tb,"deposit":p['depositTx'],"withdraw":p['withdrawTx']},
 "proof":{"vaultId":p['vaultId'],"amount":p['amount'],"withdrawGas":p['withdrawGas'],"replay":p['replay']}}
json.dump(out,open('src/lib/elysium.json','w'),indent=2); print(json.dumps(out,indent=2))
PY
echo "done. next: verify on the explorer, then set \"verified\": true in web/src/lib/elysium.json"
