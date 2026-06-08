// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockWETH is ERC20 {
    constructor() ERC20("Wrapped Ether", "WETH") {}
    function deposit() external payable { _mint(msg.sender, msg.value); }
}

contract MockUniswapFactory {
    mapping(address => mapping(address => address)) public pairs;

    function createPair(address tokenA, address tokenB) external returns (address) {
        pairs[tokenA][tokenB] = address(uint160(uint256(keccak256(abi.encode(tokenA, tokenB)))));
        pairs[tokenB][tokenA] = pairs[tokenA][tokenB];
        return pairs[tokenA][tokenB];
    }

    function getPair(address tokenA, address tokenB) external view returns (address) {
        return pairs[tokenA][tokenB];
    }
}

contract MockUniswapRouter {
    MockWETH public weth;
    MockUniswapFactory public mockFactory;

    constructor() {
        weth = new MockWETH();
        mockFactory = new MockUniswapFactory();
    }

    function WETH() external view returns (address) {
        return address(weth);
    }

    function factory() external view returns (address) {
        return address(mockFactory);
    }

    function addLiquidityETH(
        address token,
        uint amountTokenDesired,
        uint amountTokenMin,
        uint amountETHMin,
        address to,
        uint deadline
    )
        external
        payable
        returns (uint amountToken, uint amountETH, uint liquidity)
    {
        IERC20(token).transferFrom(msg.sender, address(this), amountTokenDesired);

        if (mockFactory.getPair(token, address(weth)) == address(0)) {
            mockFactory.createPair(token, address(weth));
        }

        return (amountTokenDesired, msg.value, msg.value);
    }
}
