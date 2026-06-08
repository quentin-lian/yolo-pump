# YoloPump

Memecoin launchpad with bonding curve pricing, automated Uniswap V2 graduation, and real-time trading — inspired by [Pump.fun](https://pump.fun).

## How It Works

1. **Launch** — Anyone can create a meme token. No presale, no free tokens — 80% of supply goes directly to the bonding curve pool.
2. **Trade** — Buy and sell on a linear bonding curve. Price starts low and rises as more tokens are bought. 1% fee on every trade.
3. **Graduate** — When the pool collects ~24 ETH, the token automatically graduates to Uniswap V2 with permanently locked liquidity (LP tokens burned).

## Architecture

```
┌─────────────┐     createToken      ┌──────────────┐
│ TokenFactory │ ──────────────────►  │    Token      │
│              │                      │   (ERC-20)    │
└──────┬───────┘                      └───────────────┘
       │ createPool
       ▼
┌──────────────┐     graduation       ┌──────────────┐
│ BondingCurve │ ──────────────────►  │  Uniswap V2  │
│   (trading)  │                      │  (DEX pool)  │
└──────────────┘                      └──────────────┘
```

### Smart Contracts (Solidity 0.8.24)

| Contract | Description |
|----------|-------------|
| `Token.sol` | Standard ERC-20 token, minted on creation |
| `TokenFactory.sol` | Creates tokens and registers them with the bonding curve |
| `BondingCurve.sol` | Linear bonding curve with buy/sell, fee collection, and Uniswap graduation |
| `mocks/MockUniswapRouter.sol` | Mock Uniswap V2 Router for local development |

### Frontend (React + TypeScript)

| Module | Description |
|--------|-------------|
| `wagmi` + `viem` | Wallet connection and contract interaction |
| `RainbowKit` | Multi-wallet connect UI |
| `lightweight-charts` | Real-time price chart |
| `Pinata` | IPFS upload for token logos and metadata |

## Tech Stack

- **Contracts**: Solidity, Hardhat, OpenZeppelin, Uniswap V2
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS 4
- **Web3**: Wagmi v2, viem, RainbowKit v2, @tanstack/react-query
- **Storage**: Pinata (IPFS) for token metadata and images

## Project Structure

```
yolo-pump/
├── contracts/
│   ├── Token.sol              # ERC-20 token
│   ├── TokenFactory.sol       # Token creation & registry
│   ├── BondingCurve.sol       # Bonding curve trading engine
│   └── mocks/
│       └── MockUniswapRouter.sol
├── scripts/
│   └── deploy.ts              # Deploy script (auto-updates frontend addresses)
├── test/
│   ├── bonding-curve.test.ts
│   └── token-factory.test.ts
├── frontend/
│   └── src/
│       ├── config/wagmi.ts    # Wagmi + RainbowKit config
│       ├── components/        # Navbar, CreateTokenForm, TradePanel, PriceChart, TokenCard
│       ├── pages/             # Home, Create, Token detail
│       ├── hooks/             # useTokenList, usePoolInfo
│       └── utils/             # Contract ABIs, helpers, Pinata client
├── hardhat.config.ts
└── package.json
```

## Getting Started

### Prerequisites

- Node.js >= 18
- pnpm
- MetaMask (or any EVM wallet)

### 1. Install dependencies

```bash
pnpm install
cd frontend && pnpm install
```

### 2. Start local blockchain

```bash
pnpm node
```

This starts a Hardhat node at `http://127.0.0.1:8545` with pre-funded test accounts.

### 3. Deploy contracts

Open a new terminal:

```bash
pnpm deploy:local
```

The deploy script automatically updates contract addresses in the frontend.

### 4. Start frontend

```bash
cd frontend
pnpm dev
```

Open `https://localhost:5173` in your browser.

### 5. Connect MetaMask

Import a Hardhat test account into MetaMask:

```
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

This account has 10,000 ETH for testing.

> **Note**: If you restart the Hardhat node, go to MetaMask Settings → Advanced → Clear activity and nonce data.

### Run Tests

```bash
pnpm test
```

## Tokenomics

| Parameter | Value |
|-----------|-------|
| Total Supply | 1,000,000,000 (1B) |
| Pool Supply (Bonding Curve) | 800,000,000 (80%) |
| Initial Price | 0.00000001 ETH |
| Price Curve | Linear (y = mx + b) |
| Trade Fee | 1% |
| Graduation Threshold | ~24 ETH |
| Post-Graduation | Uniswap V2 LP, tokens burned |

## License

MIT
