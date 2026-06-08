// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./Token.sol";
import "./BondingCurve.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract TokenFactory is Ownable {
    uint256 public constant TOTAL_SUPPLY = 1_000_000_000 * 1e18; // 1 billion
    uint256 public constant POOL_SUPPLY = 800_000_000 * 1e18; // 80% to bonding curve

    BondingCurve public bondingCurve;
    address[] public allTokens;

    struct TokenInfo {
        address tokenAddress;
        string name;
        string symbol;
        address creator;
        uint256 createdAt;
        string metadataURI;
    }

    mapping(address => TokenInfo) public tokenInfo;

    event TokenCreated(
        address indexed tokenAddress,
        string name,
        string symbol,
        address indexed creator,
        uint256 timestamp,
        string metadataURI
    );

    constructor(address _bondingCurve) Ownable(msg.sender) {
        bondingCurve = BondingCurve(payable(_bondingCurve));
    }

    function createToken(
        string memory name,
        string memory symbol,
        string memory metadataURI
    ) external returns (address) {
        Token token = new Token(name, symbol, TOTAL_SUPPLY, address(this));
        address tokenAddress = address(token);

        token.approve(address(bondingCurve), POOL_SUPPLY);
        bondingCurve.createPool(tokenAddress, msg.sender, POOL_SUPPLY);

        tokenInfo[tokenAddress] = TokenInfo({
            tokenAddress: tokenAddress,
            name: name,
            symbol: symbol,
            creator: msg.sender,
            createdAt: block.timestamp,
            metadataURI: metadataURI
        });

        allTokens.push(tokenAddress);

        emit TokenCreated(tokenAddress, name, symbol, msg.sender, block.timestamp, metadataURI);
        return tokenAddress;
    }

    function getTokenCount() external view returns (uint256) {
        return allTokens.length;
    }

    function getToken(uint256 index) external view returns (address) {
        return allTokens[index];
    }

    function getTokenInfo(
        address tokenAddress
    ) external view returns (TokenInfo memory) {
        return tokenInfo[tokenAddress];
    }
}
