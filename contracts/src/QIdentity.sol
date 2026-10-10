// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {WOTS} from "./WOTS.sol";

/// @title QIdentity - post-quantum developer identity per coin.
/// @notice A dev binds a token to a Merkle root of 32 WOTS public keys
/// (depth 5). Each leaf can sign exactly one update (e.g. an announcement
/// hash). Leaf i = keccak256(pkHash_i); parent = keccak256(left || right) with
/// index-based ordering (bit k of leafIndex selects the side at level k).
contract QIdentity {
    uint256 public constant DEPTH = 5;
    uint256 public constant LEAVES = 32;

    mapping(address token => bytes32) public rootOf;
    mapping(address token => address) public devOf;
    mapping(address token => uint32) public usedLeaves;

    event Registered(address indexed token, address indexed dev, bytes32 root);
    event Update(address indexed token, uint8 indexed leafIndex, bytes32 contentHash);

    error AlreadyRegistered();
    error NotRegistered();
    error ZeroRoot();
    error LeafOutOfRange();
    error LeafUsed();
    error BadProof();
    error BadSignature();

    /// @notice Bind `root` to `token`. Once per token.
    function register(address token, bytes32 root) external {
        if (root == bytes32(0)) revert ZeroRoot();
        if (rootOf[token] != bytes32(0)) revert AlreadyRegistered();
        rootOf[token] = root;
        devOf[token] = msg.sender;
        emit Registered(token, msg.sender, root);
    }

    /// @notice The exact 32-byte message leaf `leafIndex` signs.
    function postDigest(address token, uint8 leafIndex, bytes32 contentHash) public view returns (bytes32) {
        return keccak256(abi.encode(block.chainid, address(this), token, leafIndex, contentHash));
    }

    /// @notice Publish `contentHash` for `token`, signed by leaf `leafIndex`.
    function post(
        address token,
        bytes32 contentHash,
        uint8 leafIndex,
        bytes32 leafPkHash,
        bytes32[5] calldata proof,
        bytes24[34] calldata sig
    ) external {
        bytes32 root = rootOf[token];
        if (root == bytes32(0)) revert NotRegistered();
        if (leafIndex >= LEAVES) revert LeafOutOfRange();
        uint32 bit = uint32(1) << leafIndex;
        if (usedLeaves[token] & bit != 0) revert LeafUsed();

        if (!WOTS.verify(leafPkHash, postDigest(token, leafIndex, contentHash), sig)) revert BadSignature();

        bytes32 node = keccak256(abi.encodePacked(leafPkHash));
        uint256 idx = leafIndex;
        for (uint256 k; k < DEPTH; ++k) {
            node = (idx & 1) == 0
                ? keccak256(abi.encodePacked(node, proof[k]))
                : keccak256(abi.encodePacked(proof[k], node));
            idx >>= 1;
        }
        if (node != root) revert BadProof();

        usedLeaves[token] |= bit;
        emit Update(token, leafIndex, contentHash);
    }

    /// @notice Number of leaves already consumed for `token` (0..32).
    function leavesUsed(address token) external view returns (uint256 n) {
        uint32 m = usedLeaves[token];
        while (m != 0) {
            m &= m - 1;
            unchecked { ++n; }
        }
    }
}
