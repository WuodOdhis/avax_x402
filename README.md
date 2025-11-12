# hack2build-ai-payments

AI Payments MVP for Hack2Build using x402 + EIP-8004 patterns on Avalanche Fuji. Monorepo contains Foundry smart contracts, a TypeScript agent server exposing HTTP 402 payment requests, a Next.js 14 frontend, and TypeScript deployment/demo scripts.

## Architecture

- **Contracts** (`packages/contracts`): 
  - `AgentRegistry` for registering AI agents with metadata and reputation.
  - `PaymentReceipt` for on-chain payment receipts (payer/payee/amount/txHash/timestamp).
- **Agent Server** (`packages/agent-server`): 
  - Express server acting as the "seller". 
  - `GET /agent/:id` responds with HTTP 402 and `x402` payload (price, currency, payee, pay endpoint).
  - `POST /verify` verifies payment via RPC and optionally records proof to `PaymentReceipt`.
- **Web** (`packages/web`): 
  - Next.js 14 app with Tailwind.
  - Lists agents by reading `AgentRegistered` events from `AgentRegistry`.
  - Agent page handles x402 flow: fetch 402 → pay USDC.e via wallet → call `/verify`.
- **Scripts** (`packages/scripts`): 
  - Deploy both contracts to Fuji.
  - Register a demo agent.
  - Demo run to record a receipt.

## Prerequisites

- Node.js 18+ and pnpm 8+
- Foundry (forge/cast): `curl -L https://foundry.paradigm.xyz | bash`
- Wallet funded with Fuji AVAX for gas and test USDC.e

## Setup

```bash
pnpm install
```

Create per-package `.env` files using included variable lists below:
- `packages/agent-server/.env`
- `packages/web/.env.local`
- For deployment/scripts: export env vars in your shell before running scripts

Required vars:
- `RPC` (Avalanche Fuji RPC, e.g. https://api.avax-test.network/ext/bc/C/rpc)
- `PRIVATE_KEY` (deployer key, 0x-prefixed)
- `AGENT_WALLET` (seller address)
- `USDC` (Fuji USDC.e address: 0x5425890298AED601595a70AB815c96711a31Bc65)
- `AGENTREGISTRY_ADDRESS`, `PAYMENTRECEIPT_ADDRESS` (after deploy)
- `NEXT_PUBLIC_*` for frontend (RPC URL, Agent server URL, token/contract addresses, start block)

## Workspace Commands

```bash
# Frontend and agent server
pnpm dev:web
pnpm dev:agent

# Contracts (Foundry)
pnpm build:contracts
pnpm test:contracts

# Deployment & scripts
pnpm deploy:contracts
pnpm register:agent
pnpm demo
```

## x402 Headers (Seller → Client)

When the client requests an agent (`GET /agent/:id`), the seller replies `402 Payment Required` and includes these headers:

- `x402-price`: minimal price in token units (e.g., 10000 for 0.01 USDC.e with 6 decimals)
- `x402-currency`: currency name (USDC.e)
- `x402-token`: ERC20 token address (Fuji USDC.e)
- `x402-payee`: the seller’s receiving address
- `x402-pay-endpoint`: relative path to verification endpoint (`/verify`)
- `x402-chain-id`: 43113 (Fuji)

The JSON body mirrors these values and includes a `task` hint.

### Test x402 headers quickly

```bash
pnpm --filter @hack2build/scripts test:x402 http://localhost:4000 summarizer
# Or include a tx hash you paid with to exercise /verify
pnpm --filter @hack2build/scripts test:x402 http://localhost:4000 summarizer 0xYourTxHash
```

## Deploy to Avalanche Fuji

1) Build contracts:
```bash
pnpm build:contracts
```

2) Deploy:
```bash
export RPC=https://api.avax-test.network/ext/bc/C/rpc
export PRIVATE_KEY=0xYOUR_KEY
pnpm deploy:contracts
```
Copy printed addresses into:
```
AGENTREGISTRY_ADDRESS=0x...
PAYMENTRECEIPT_ADDRESS=0x...
```

3) Register a demo agent:
```bash
export AGENTREGISTRY_ADDRESS=0xYourRegistry
pnpm register:agent
``>

## Run Locally

```bash
# Start agent server (x402 seller)
cd packages/agent-server # create .env with RPC, AGENT_WALLET, USDC, PAYMENT_RECEIPT_ADDRESS (optional)
pnpm dev

# Start web
cd ../web # create .env.local with NEXT_PUBLIC_* vars
pnpm dev
```

Navigate to `http://localhost:3000`. Click an agent → "Run Agent" → approve USDC.e transfer in wallet → verification via `/verify`.

## Notes

- Payments are verified on-chain via RPC, not client claims.
- `PaymentReceipt` can store a proof that a payment occurred (optional in `/verify`).
- Frontend enumerates agents by scanning `AgentRegistered` events from a configurable start block.

## Local E2E (Anvil) – Optional

Run a full off-chain simulation of the x402 flow using a local Anvil chain:

```bash
# Requires foundry (anvil) in PATH
pnpm --filter @hack2build/scripts e2e:anvil
```

What it does:
- Spawns Anvil on 8545
- Deploys `AgentRegistry`, `PaymentReceipt`, and `MockUSDC` (6 decimals)
- Starts the agent server on port 4001 pointing to Anvil and the mock token
- Requests `/agent/summarizer`, approves + transfers mock USDC, then calls `/verify`
- Prints verification JSON

## Avalanche Fuji Tips

- RPC: `https://api.avax-test.network/ext/bc/C/rpc`
- Explorer: `https://testnet.snowtrace.io`
- Faucet: `https://faucet.avax.network/?chain=fuji`
- USDC.e (Fuji): `0x5425890298AED601595a70AB815c96711a31Bc65`

## Hackathon Submission Checklist

- Deployed contract addresses (Fuji)
- Demo transaction hashes
- Localhost URLs for frontend and agent server
- Short demo video and architecture diagram


