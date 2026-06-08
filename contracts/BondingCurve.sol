// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@uniswap/v2-periphery/contracts/interfaces/IUniswapV2Router02.sol";
import "@uniswap/v2-core/contracts/interfaces/IUniswapV2Factory.sol";

contract BondingCurve is ReentrancyGuard, Ownable {
    struct Pool {
        address token;
        address creator;
        uint256 tokenBalance;
        uint256 ethBalance;
        uint256 tokensSold;
        bool graduated;
    }

    uint256 public constant INITIAL_PRICE = 1e10; // 0.00000001 ether (wei)
    uint256 public constant SLOPE = 1e4; // slope in wei per token (scaled)
    uint256 public constant GRADUATION_THRESHOLD = 24 ether;
    uint256 public constant FEE_PERCENT = 1;
    uint256 public constant PRECISION = 1e18;

    IUniswapV2Router02 public uniswapRouter;
    address public factory;
    uint256 public collectedFees;

    mapping(address => Pool) public pools;
    address[] public allPools;

    event PoolCreated(address indexed token, address indexed creator);
    event Trade(
        address indexed token,
        address indexed trader,
        bool isBuy,
        uint256 ethAmount,
        uint256 tokenAmount,
        uint256 newPrice
    );
    event Graduated(
        address indexed token,
        address pair,
        uint256 ethAmount,
        uint256 tokenAmount
    );

    modifier onlyFactory() {
        require(msg.sender == factory, "Only factory");
        _;
    }

    modifier poolExists(address token) {
        require(pools[token].token != address(0), "Pool does not exist");
        _;
    }

    modifier notGraduated(address token) {
        require(!pools[token].graduated, "Pool already graduated");
        _;
    }

    constructor(address _uniswapRouter) Ownable(msg.sender) {
        uniswapRouter = IUniswapV2Router02(_uniswapRouter);
    }

    function setFactory(address _factory) external onlyOwner {
        require(factory == address(0), "Factory already set");
        factory = _factory;
    }

    function createPool(
        address token,
        address creator,
        uint256 tokenAmount
    ) external onlyFactory {
        require(pools[token].token == address(0), "Pool already exists");

        IERC20(token).transferFrom(msg.sender, address(this), tokenAmount);

        pools[token] = Pool({
            token: token,
            creator: creator,
            tokenBalance: tokenAmount,
            ethBalance: 0,
            tokensSold: 0,
            graduated: false
        });

        allPools.push(token);
        emit PoolCreated(token, creator);
    }

    function buy(
        address token
    )
        external
        payable
        nonReentrant
        poolExists(token)
        notGraduated(token)
    {
        require(msg.value > 0, "Must send ETH");

        uint256 fee = (msg.value * FEE_PERCENT) / 100;
        uint256 ethAfterFee = msg.value - fee;
        collectedFees += fee;

        Pool storage pool = pools[token];
        uint256 tokensToBuy = _calculateBuyTokens(pool.tokensSold, ethAfterFee);
        require(tokensToBuy > 0, "Insufficient ETH");
        require(tokensToBuy <= pool.tokenBalance, "Not enough tokens in pool");

        pool.tokenBalance -= tokensToBuy;
        pool.ethBalance += ethAfterFee;
        pool.tokensSold += tokensToBuy;

        IERC20(token).transfer(msg.sender, tokensToBuy);

        emit Trade(
            token,
            msg.sender,
            true,
            ethAfterFee,
            tokensToBuy,
            getCurrentPrice(token)
        );

        if (pool.ethBalance >= GRADUATION_THRESHOLD) {
            _graduate(token);
        }
    }

    function sell(
        address token,
        uint256 tokenAmount
    )
        external
        nonReentrant
        poolExists(token)
        notGraduated(token)
    {
        require(tokenAmount > 0, "Must sell > 0");

        Pool storage pool = pools[token];
        uint256 ethToReturn = _calculateSellReturn(pool.tokensSold, tokenAmount);
        uint256 fee = (ethToReturn * FEE_PERCENT) / 100;
        uint256 ethAfterFee = ethToReturn - fee;
        collectedFees += fee;

        require(ethAfterFee <= pool.ethBalance, "Not enough ETH in pool");

        IERC20(token).transferFrom(msg.sender, address(this), tokenAmount);

        pool.tokenBalance += tokenAmount;
        pool.ethBalance -= ethToReturn;
        pool.tokensSold -= tokenAmount;

        (bool success, ) = payable(msg.sender).call{value: ethAfterFee}("");
        require(success, "ETH transfer failed");

        emit Trade(
            token,
            msg.sender,
            false,
            ethAfterFee,
            tokenAmount,
            getCurrentPrice(token)
        );
    }

    /// @dev cost = INITIAL_PRICE * n + SLOPE * (n * a + n^2 / 2) / PRECISION
    function _calculateBuyTokens(
        uint256 currentSold,
        uint256 ethAmount
    ) internal pure returns (uint256) {
        // Binary search for the number of tokens that can be bought
        uint256 low = 0;
        uint256 high = 1_000_000_000 * PRECISION; // max possible
        uint256 mid;

        while (low < high) {
            mid = (low + high + 1) / 2;
            uint256 cost = _calculateCost(currentSold, mid);
            if (cost <= ethAmount) {
                low = mid;
            } else {
                high = mid - 1;
            }
        }
        return low;
    }

    /// @dev cost = integral from a to (a+n) of (INITIAL_PRICE + SLOPE * x) dx
    ///          = INITIAL_PRICE * n + SLOPE * (2 * a * n + n^2) / (2 * PRECISION)
    function _calculateCost(
        uint256 currentSold,
        uint256 tokenAmount
    ) public pure returns (uint256) {
        uint256 linearCost = (INITIAL_PRICE * tokenAmount) / PRECISION;
        uint256 quadraticCost = (SLOPE *
            (2 * currentSold * tokenAmount + tokenAmount * tokenAmount)) /
            (2 * PRECISION * PRECISION);
        return linearCost + quadraticCost;
    }

    /// @dev refund = integral from (a-n) to a of (INITIAL_PRICE + SLOPE * x) dx
    function _calculateSellReturn(
        uint256 currentSold,
        uint256 tokenAmount
    ) public pure returns (uint256) {
        require(tokenAmount <= currentSold, "Cannot sell more than sold");
        uint256 newSold = currentSold - tokenAmount;
        uint256 costAtCurrent = _calculateCost(0, currentSold);
        uint256 costAtNew = _calculateCost(0, newSold);
        return costAtCurrent - costAtNew;
    }

    function getCurrentPrice(address token) public view returns (uint256) {
        Pool storage pool = pools[token];
        return INITIAL_PRICE + (SLOPE * pool.tokensSold) / PRECISION;
    }

    function getPoolInfo(address token) external view returns (Pool memory) {
        return pools[token];
    }

    function getPoolCount() external view returns (uint256) {
        return allPools.length;
    }

    function getPoolByIndex(uint256 index) external view returns (address) {
        return allPools[index];
    }

    function _graduate(address token) internal {
        Pool storage pool = pools[token];
        pool.graduated = true;

        uint256 ethForLiquidity = pool.ethBalance;
        uint256 tokensForLiquidity = pool.tokenBalance;

        pool.ethBalance = 0;
        pool.tokenBalance = 0;

        IERC20(token).approve(address(uniswapRouter), tokensForLiquidity);

        (uint256 amountToken, uint256 amountETH, ) = uniswapRouter
            .addLiquidityETH{value: ethForLiquidity}(
            token,
            tokensForLiquidity,
            0, // accept any amount of tokens
            0, // accept any amount of ETH
            address(0), // burn LP tokens
            block.timestamp + 300
        );

        address pair = IUniswapV2Factory(uniswapRouter.factory()).getPair(
            token,
            uniswapRouter.WETH()
        );

        emit Graduated(token, pair, amountETH, amountToken);
    }

    function withdrawFees() external onlyOwner {
        uint256 fees = collectedFees;
        collectedFees = 0;
        (bool success, ) = payable(owner()).call{value: fees}("");
        require(success, "Fee withdrawal failed");
    }

    receive() external payable {}
}
