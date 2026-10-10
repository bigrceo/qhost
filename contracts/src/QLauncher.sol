// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// One-signature launch for qHOST.
///
/// The Karat launchpad wants an opening buy paid in the paired stock, which costs a
/// trader three transactions from an ETH wallet (swap, approve, create). This contract
/// does the three in one payable call: it swaps the ETH sent into the paired asset,
/// opens the pool with it, and forwards the coins bought to the caller.
///
/// It never holds funds between calls, has no owner and no upgrade path. If any step
/// fails the whole transaction reverts and the caller keeps their ETH.
interface IERC20Q {
    function balanceOf(address) external view returns (uint256);
    function approve(address, uint256) external returns (bool);
    function transfer(address, uint256) external returns (bool);
}

struct PoolKey {
    address currency0;
    address currency1;
    uint24 fee;
    int24 tickSpacing;
    address hooks;
}

struct Hop {
    PoolKey key;
    bool zeroForOne;
}

interface IKaratRouter {
    function swapExactInput(Hop[] calldata path, uint256 amountIn, uint256 minOut, address to) external payable returns (uint256);
}

interface IKaratLaunchpad {
    function create(string calldata name, string calldata symbol, string calldata logoURI, address pairAsset, uint24 feePips, uint24 creatorSharePips, uint256 firstBuyAmount)
        external
        returns (address token, bytes32 poolId);
}

contract QLauncher {
    IKaratRouter public immutable router;
    IKaratLaunchpad public immutable launchpad;

    /// the wallet that launched each coin (the launchpad itself records this contract as creator)
    mapping(address token => address dev) public devOf;
    address[] public launched;

    event Launched(address indexed dev, address indexed token, address indexed pairAsset, bytes32 poolId, uint256 ethIn, uint256 assetIn, uint256 tokensOut);

    error NoEth();
    error BadPath();
    error Reentrancy();

    uint256 private _lock = 1;

    constructor(address router_, address launchpad_) {
        router = IKaratRouter(router_);
        launchpad = IKaratLaunchpad(launchpad_);
    }

    struct Coin {
        string name;
        string symbol;
        string logoURI;
        address pairAsset;
        uint24 feePips;
        /// minimum paired asset the ETH must buy, protects the caller from a bad swap
        uint256 minAsset;
    }

    /// @param path  hops from native ETH to `c.pairAsset` (built off-chain from the chain's v4 pools)
    function launch(Coin calldata c, Hop[] calldata path) external payable returns (address token, bytes32 poolId, uint256 tokensOut) {
        if (_lock != 1) revert Reentrancy();
        _lock = 2;
        if (msg.value == 0) revert NoEth();
        if (path.length == 0) revert BadPath();

        uint256 assetIn = router.swapExactInput{value: msg.value}(path, msg.value, c.minAsset, address(this));
        // only spend what this call bought, never a balance someone may have sent here
        IERC20Q(c.pairAsset).approve(address(launchpad), assetIn);
        (token, poolId) = launchpad.create(c.name, c.symbol, c.logoURI, c.pairAsset, c.feePips, 0, assetIn);

        tokensOut = IERC20Q(token).balanceOf(address(this));
        if (tokensOut > 0) IERC20Q(token).transfer(msg.sender, tokensOut);

        devOf[token] = msg.sender;
        launched.push(token);
        emit Launched(msg.sender, token, c.pairAsset, poolId, msg.value, assetIn, tokensOut);
        _lock = 1;
    }

    function launchedCount() external view returns (uint256) {
        return launched.length;
    }
}
