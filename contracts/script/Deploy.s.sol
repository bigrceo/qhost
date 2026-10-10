// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script, console} from "forge-std/Script.sol";
import {QVault} from "../src/QVault.sol";
import {QIdentity} from "../src/QIdentity.sol";
import {QBunker} from "../src/QBunker.sol";

/// CANARY=0x... forge script script/Deploy.s.sol --rpc-url https://rpc.mainnet.chain.robinhood.com --account <name> --broadcast
/// CANARY: an EOA whose private key has been destroyed, funded with some ETH BEFORE deploying
/// (its balance at deploy time becomes the baseline).
contract Deploy is Script {
    function run() external returns (QVault vault, QIdentity identity, QBunker bunker) {
        address canary = vm.envAddress("CANARY");
        require(canary != address(0), "CANARY unset");
        vm.startBroadcast();
        vault = new QVault();
        identity = new QIdentity();
        bunker = new QBunker(canary, payable(address(vault)));
        vm.stopBroadcast();
        console.log("chainId  ", block.chainid);
        console.log("QVault   ", address(vault));
        console.log("QIdentity", address(identity));
        console.log("QBunker  ", address(bunker));
        console.log("canary   ", canary, "baseline", canary.balance);
    }
}
