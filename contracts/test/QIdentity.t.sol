// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {QIdentity} from "../src/QIdentity.sol";
import {Ref} from "./Ref.sol";

contract QIdentityTest is Test {
    bytes32 constant SEED = keccak256("qompute-identity-seed");
    QIdentity id;
    address token = address(0x70CE);
    Ref.Tree tree;

    function setUp() public {
        id = new QIdentity();
        tree = Ref.identityTree(SEED);
        id.register(token, tree.root);
    }

    function _post(uint8 i, bytes32 content) internal {
        (bytes24[34] memory sk, bytes32 pk) = Ref.keygen(SEED, i);
        assertEq(pk, tree.leaves[i]);
        bytes32 d = id.postDigest(token, i, content);
        id.post(token, content, i, pk, Ref.proof(tree, i), Ref.sign(sk, d));
    }

    function test_RegisterOnce() public {
        assertEq(id.rootOf(token), tree.root);
        assertEq(id.devOf(token), address(this));
        vm.expectRevert(QIdentity.AlreadyRegistered.selector);
        id.register(token, tree.root);
        vm.expectRevert(QIdentity.NotRegistered.selector);
        id.post(address(1), bytes32(0), 0, bytes32(0), tree_proof0(), Ref.sign(Ref_sk(0), bytes32(0)));
    }

    function tree_proof0() internal view returns (bytes32[5] memory) { return Ref.proof(tree, 0); }
    function Ref_sk(uint32 i) internal pure returns (bytes24[34] memory sk) { (sk,) = Ref.keygen(SEED, i); }

    function test_PostAndReuseFails() public {
        vm.expectEmit(true, true, true, true);
        emit QIdentity.Update(token, 7, keccak256("gm"));
        _post(7, keccak256("gm"));
        assertEq(id.leavesUsed(token), 1);
        assertEq(id.usedLeaves(token), uint32(1) << 7);

        (bytes24[34] memory sk, bytes32 pk) = Ref.keygen(SEED, 7);
        bytes32 d = id.postDigest(token, 7, keccak256("again"));
        vm.expectRevert(QIdentity.LeafUsed.selector);
        id.post(token, keccak256("again"), 7, pk, Ref.proof(tree, 7), Ref.sign(sk, d));
    }

    function test_WrongProofFails() public {
        (bytes24[34] memory sk, bytes32 pk) = Ref.keygen(SEED, 3);
        bytes32 d = id.postDigest(token, 3, keccak256("x"));
        bytes32[5] memory p = Ref.proof(tree, 3);
        p[2] = bytes32(uint256(p[2]) ^ 1);
        vm.expectRevert(QIdentity.BadProof.selector);
        id.post(token, keccak256("x"), 3, pk, p, Ref.sign(sk, d));
        // proof of another index
        vm.expectRevert(QIdentity.BadProof.selector);
        id.post(token, keccak256("x"), 3, pk, Ref.proof(tree, 4), Ref.sign(sk, d));
        // right proof, key not in tree
        (bytes24[34] memory sk2, bytes32 pk2) = Ref.keygen(keccak256("other"), 3);
        vm.expectRevert(QIdentity.BadProof.selector);
        id.post(token, keccak256("x"), 3, pk2, Ref.proof(tree, 3), Ref.sign(sk2, d));
    }

    function test_WrongSigFails() public {
        (bytes24[34] memory sk, bytes32 pk) = Ref.keygen(SEED, 3);
        bytes32 d = id.postDigest(token, 3, keccak256("x"));
        vm.expectRevert(QIdentity.BadSignature.selector);
        id.post(token, keccak256("y"), 3, pk, Ref.proof(tree, 3), Ref.sign(sk, d));
        // leaf index mismatch in digest
        vm.expectRevert(QIdentity.BadSignature.selector);
        id.post(token, keccak256("x"), 4, pk, Ref.proof(tree, 3), Ref.sign(sk, d));
    }

    function test_AllLeavesExhausted() public {
        for (uint8 i; i < 32; ++i) _post(i, keccak256(abi.encode("post", i)));
        assertEq(id.leavesUsed(token), 32);
        assertEq(id.usedLeaves(token), type(uint32).max);
        (bytes24[34] memory sk, bytes32 pk) = Ref.keygen(SEED, 0);
        bytes32 d = id.postDigest(token, 0, keccak256("33"));
        vm.expectRevert(QIdentity.LeafUsed.selector);
        id.post(token, keccak256("33"), 0, pk, Ref.proof(tree, 0), Ref.sign(sk, d));
        vm.expectRevert(QIdentity.LeafOutOfRange.selector);
        id.post(token, keccak256("33"), 32, pk, Ref.proof(tree, 0), Ref.sign(sk, d));
    }
}
