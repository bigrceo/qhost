// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {IERC20Q, PoolKey, Hop, IKaratRouter} from "./QLauncher.sol";

interface IKaratLaunchpadV2 {
    function create(string calldata name, string calldata symbol, string calldata logoURI, address pairAsset, uint24 feePips, uint24 creatorSharePips, uint256 firstBuyAmount)
        external
        returns (address token, bytes32 poolId);
    function collectPoolFees(bytes32 poolId) external;
    function poolIdOf(address token) external view returns (bytes32);
}

/// One-signature launch, with a fee stream.
///
/// Same single payable call as QLauncher (swap ETH, open the pool, forward the coins).
/// The difference: each coin is created with the launchpad's maximum creator share (15 % of
/// its trading fees), and this contract is the creator on record. When fees are collected
/// for a coin, that share is split here between the wallet that launched the coin and the
/// qHOST house wallet.
///
/// No owner, no upgrade path. `house` and `devBps` are fixed at deployment.
contract QLauncherV2 {
    IKaratRouter public immutable router;
    IKaratLaunchpadV2 public immutable launchpad;
    /// receives the house part of every creator fee
    address public immutable house;
    /// the launching wallet's part of the creator fee, in basis points (the rest goes to `house`)
    uint16 public immutable devBps;
    uint24 public constant CREATOR_SHARE_PIPS = 150_000; // the launchpad's cap: 15 % of trading fees

    mapping(address token => address dev) public devOf;
    mapping(address token => address asset) public assetOf;
    address[] public launched;

    event Launched(address indexed dev, address indexed token, address indexed pairAsset, bytes32 poolId, uint256 ethIn, uint256 assetIn, uint256 tokensOut);
    event Collected(address indexed token, address indexed dev, address asset, uint256 toDev, uint256 toHouse);

    error NoEth();
    error BadPath();
    error Reentrancy();
    error UnknownCoin();
    error BadConfig();

    uint256 private _lock = 1;

    modifier lock() {
        if (_lock != 1) revert Reentrancy();
        _lock = 2;
        _;
        _lock = 1;
    }

    constructor(address router_, address launchpad_, address house_, uint16 devBps_) {
        if (house_ == address(0) || devBps_ > 10_000) revert BadConfig();
        router = IKaratRouter(router_);
        launchpad = IKaratLaunchpadV2(launchpad_);
        house = house_;
        devBps = devBps_;
    }

    struct Coin {
        string name;
        string symbol;
        string logoURI;
        address pairAsset;
        uint24 feePips;
        uint256 minAsset;
    }

    function launch(Coin calldata c, Hop[] calldata path) external payable lock returns (address token, bytes32 poolId, uint256 tokensOut) {
        if (msg.value == 0) revert NoEth();
        if (path.length == 0) revert BadPath();

        uint256 assetIn = router.swapExactInput{value: msg.value}(path, msg.value, c.minAsset, address(this));
        IERC20Q(c.pairAsset).approve(address(launchpad), assetIn);
        (token, poolId) = launchpad.create(c.name, c.symbol, c.logoURI, c.pairAsset, c.feePips, CREATOR_SHARE_PIPS, assetIn);

        tokensOut = IERC20Q(token).balanceOf(address(this));
        if (tokensOut > 0) IERC20Q(token).transfer(msg.sender, tokensOut);

        devOf[token] = msg.sender;
        assetOf[token] = c.pairAsset;
        launched.push(token);
        emit Launched(msg.sender, token, c.pairAsset, poolId, msg.value, assetIn, tokensOut);
    }

    /// Collects a coin's accrued trading fees on the launchpad and pays out the creator share.
    /// Anyone can call it. Fees someone collected directly on the launchpad arrive here without
    /// a coin attached; those are swept to the house first, so a dev is only ever paid for
    /// what this call itself collected for their coin.
    function collect(address token) external lock returns (uint256 toDev, uint256 toHouse) {
        address dev = devOf[token];
        if (dev == address(0)) revert UnknownCoin();
        IERC20Q asset = IERC20Q(assetOf[token]);

        uint256 stray = asset.balanceOf(address(this));
        if (stray > 0) asset.transfer(house, stray);

        launchpad.collectPoolFees(launchpad.poolIdOf(token));

        uint256 got = asset.balanceOf(address(this));
        toDev = (got * devBps) / 10_000;
        toHouse = got - toDev;
        if (toDev > 0) asset.transfer(dev, toDev);
        if (toHouse > 0) asset.transfer(house, toHouse);
        emit Collected(token, dev, address(asset), toDev, toHouse + stray);
    }

    function launchedCount() external view returns (uint256) {
        return launched.length;
    }
}
