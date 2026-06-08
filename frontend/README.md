# YoloPump Frontend

React frontend for the YoloPump memecoin launchpad.

## Tech Stack

- **React 19** + TypeScript
- **Vite** with HTTPS dev server (`@vitejs/plugin-basic-ssl`)
- **Tailwind CSS 4**
- **Wagmi v2** + **viem** — contract reads/writes
- **RainbowKit v2** — wallet connection UI
- **@tanstack/react-query** — async state management
- **lightweight-charts** — real-time price charts
- **Pinata** — IPFS upload for token logos and metadata

## Project Structure

```
src/
├── config/
│   └── wagmi.ts              # Chain config (Hardhat localhost)
├── components/
│   ├── navbar.tsx             # Top nav with RainbowKit ConnectButton
│   ├── create-token-form.tsx  # Token creation form with IPFS upload
│   ├── trade-panel.tsx        # Buy/sell panel with auto-approve
│   ├── price-chart.tsx        # Candlestick chart from on-chain events
│   └── token-card.tsx         # Token card for discovery grid
├── pages/
│   ├── home.tsx               # Token discovery list
│   ├── create.tsx             # Launch a new token
│   └── token.tsx              # Token detail with stats and trading
├── hooks/
│   └── use-token-data.ts      # useTokenList + usePoolInfo (polling)
├── utils/
│   ├── contracts.ts           # Contract addresses and ABIs
│   ├── helpers.ts             # formatEth, shortenAddress, etc.
│   └── pinata.ts              # IPFS upload client
├── types/
│   └── index.ts               # TypeScript interfaces
├── main.tsx                   # App entry with providers
└── App.tsx                    # Router setup
```

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your Pinata credentials:

```
VITE_PINATA_JWT=your_pinata_jwt
VITE_PINATA_GATEWAY=your_gateway_domain
```

Token creation works without Pinata — logos and descriptions are optional.

### 3. Start dev server

```bash
pnpm dev
```

Opens at `https://localhost:5173` (HTTPS required for MetaMask on localhost).

## Available Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start dev server with HMR |
| `pnpm build` | Type-check and build for production |
| `pnpm preview` | Preview production build |
| `pnpm lint` | Run ESLint |

## Contract Integration

Contract addresses in `src/utils/contracts.ts` are auto-updated by the deploy script (`pnpm deploy:local` in the root directory). No manual config needed after deployment.

### Hooks

- **`useTokenList()`** — Fetches all tokens from TokenFactory, polls every 15s
- **`usePoolInfo(address)`** — Fetches pool data and price for a single token, polls every 10s

### Write Operations

All write operations use Wagmi's `useWriteContract`:

- `createToken(name, symbol, metadataURI)` → TokenFactory
- `buy(token)` with ETH value → BondingCurve
- `approve(spender, amount)` → Token ERC-20
- `sell(token, amount)` → BondingCurve
