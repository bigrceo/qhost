// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {WOTS} from "../src/WOTS.sol";
import {QVault} from "../src/QVault.sol";
import {QIdentity} from "../src/QIdentity.sol";
import {Ref} from "./Ref.sol";

/// Writes ts/vectors.json, consumed by ts/check-vectors.mjs.
contract VectorsTest is Test {
    function test_WriteVectors() public {
        bytes32 seed = keccak256("qompute vectors seed");
        string memory o = "v";
        vm.serializeBytes32(o, "seed", seed);

        // key 0 + signature
        (bytes24[34] memory sk, bytes32 pk) = Ref.keygen(seed, 0);
        bytes32 d = keccak256("qompute digest");
        bytes24[34] memory sig = Ref.sign(sk, d);
        assertTrue(WOTS.verify(pk, d, sig));
        vm.serializeBytes32(o, "pkHash0", pk);
        vm.serializeBytes32(o, "pkHash7", _pk(seed, 7));
        vm.serializeBytes32(o, "pkHash12345", _pk(seed, 12345));
        vm.serializeBytes32(o, "digest", d);
        vm.serializeBytes(o, "secrets0", _pack(sk));
        vm.serializeBytes(o, "sig0", _pack(sig));

        // identity tree
        Ref.Tree memory t = Ref.identityTree(seed);
        bytes32[] memory leaves = new bytes32[](32);
        for (uint256 i; i < 32; ++i) leaves[i] = t.leaves[i];
        vm.serializeBytes32(o, "leaves", leaves);
        vm.serializeBytes32(o, "root", t.root);
        bytes32[5] memory p = Ref.proof(t, 11);
        bytes32[] memory pd = new bytes32[](5);
        for (uint256 i; i < 5; ++i) pd[i] = p[i];
        vm.serializeBytes32(o, "proof11", pd);

        _digests(o, seed, pk);
    }

    function _digests(string memory o, bytes32 seed, bytes32 pk) internal {
        // digests at chainId 4663 and fixed contract addresses
        vm.chainId(4663);
        QVault vault = QVault(payable(address(0x1111111111111111111111111111111111111111)));
        vm.etch(address(vault), address(new QVault()).code);
        QIdentity id = QIdentity(address(0x2222222222222222222222222222222222222222));
        vm.etch(address(id), address(new QIdentity()).code);
        bytes32 wd = vault.withdrawDigest(pk, address(0xaAaAaAaaAaAaAaaAaAAAAAAAAaaaAaAaAaaAaaAa), address(0xbBbBBBBbbBBBbbbBbbBbbbbBBbBbbbbBbBbbBBbB), 123456789, _pk(seed, 1));
        vm.serializeBytes32(o, "withdrawDigest", wd);
        bytes32 pdg = id.postDigest(address(0xCcCCccccCCCCcCCCCCCcCcCccCcCCCcCcccccccC), 11, keccak256("content"));
        string memory json = vm.serializeBytes32(o, "postDigest", pdg);
        vm.writeJson(json, "./ts/vectors.json");
    }

    /// Tight 816-byte packing (abi.encodePacked pads array elements to 32 bytes).
    function _pack(bytes24[34] memory a) internal pure returns (bytes memory out) {
        for (uint256 i; i < 34; ++i) out = bytes.concat(out, a[i]);
    }

    function _pk(bytes32 seed, uint32 i) internal pure returns (bytes32 pk) { (, pk) = Ref.keygen(seed, i); }
}
