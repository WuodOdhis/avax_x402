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

## Testing & Quality Assurance

### Unit Tests (Foundry)
```bash
pnpm test:contracts
```
Runs 8 tests:
- `AgentRegistry`: registration, duplicate prevention, owner-only updates
- `PaymentReceipt`: record payment, multiple payments, edge cases

### x402 Header Compliance
```bash
# Test x402 headers (requires agent server running)
pnpm --filter @hack2build/scripts test:x402 http://localhost:4000 summarizer

# With payment verification (provide your tx hash)
pnpm --filter @hack2build/scripts test:x402 http://localhost:4000 summarizer 0xYourTxHash
```

### End-to-End Integration (Local Anvil)
```bash
pnpm --filter @hack2build/scripts e2e:anvil
```
This simulates the complete flow on a local blockchain:
1. Deploys contracts and MockUSDC
2. Starts agent server pointing to Anvil
3. Fetches x402 payment request
4. Approves and transfers mock USDC
5. Verifies payment and executes agent task

## For Judges & Evaluators

### Quick Start (5 minutes)
1. **View Deployed Contracts**:
   - AgentRegistry: [0x00Df8e84CA792796092CEcFDc2c7cC241DD123bD](https://testnet.snowtrace.io/address/0x00Df8e84CA792796092CEcFDc2c7cC241DD123bD)
   - PaymentReceipt: [0x339b4Ee0c9873c02A883BA1Bedfdc601635F1AE2](https://testnet.snowtrace.io/address/0x339b4Ee0c9873c02A883BA1Bedfdc601635F1AE2)
   - Example Payment: [0x3c2861867dca89fc29a53f82c2f55585756aea35098c3d26fa748db170b5e62a](https://testnet.snowtrace.io/tx/0x3c2861867dca89fc29a53f82c2f55585756aea35098c3d26fa748db170b5e62a)

2. **Test Locally (No Fuji setup required)**:
```bash
git clone https://github.com/WuodOdhis/avax_x402.git
cd avax_x402/hack2build-ai-payments
pnpm install
pnpm test:contracts        # Run Foundry tests
pnpm --filter @hack2build/scripts e2e:anvil  # Full E2E on local chain
```

3. **Verify EIP-8004 Compliance**:
   - Read `spec/eip-8004.md` for mapping documentation
   - View example metadata: `packages/scripts/metadata/summarizer.json`
   - See on-chain metadata hash in `AgentRegistry.agents[agentId].metadataHash`

4. **Verify x402 Protocol**:
```bash
# Start services (in separate terminals)
cd packages/agent-server && pnpm build && node dist/index.js
cd packages/web && pnpm dev

# Test x402 headers
curl -i http://localhost:4000/agent/summarizer
# Should return: 402 Payment Required + x402-* headers
```

5. **Test Frontend Flow** (requires MetaMask + Fuji USDC.e):
   - Visit http://localhost:3000
   - Connect MetaMask (will auto-switch to Fuji)
   - Click agent → enter text → "Run Agent"
   - Observe: approval → payment → verification → result

### Key Features to Evaluate
- ✅ **EIP-8004**: `AgentRegistry` stores `metadataHash` (keccak256) for integrity verification
- ✅ **x402 Headers**: Server returns standard `x402-price`, `x402-currency`, `x402-token`, `x402-payee`, `x402-pay-endpoint`, `x402-chain-id`
- ✅ **Trustless Verification**: Server parses ERC20 `Transfer(from, to, value)` logs and validates:
  - Token contract address matches USDC.e
  - Payee address matches seller
  - Amount >= required price
  - Transaction has ≥1 confirmations
- ✅ **Frontend UX**: Balance checks, explicit approval flow, detailed error messages (wallet rejection, insufficient funds, network issues)
- ✅ **Real Tasks**: Agents perform actual work (summarize, sentiment analysis) after payment verification

### Architecture Verification
```
Client (Next.js)
  ↓ GET /agent/:id
Server (Express) → 402 + x402 headers
  ↓
Client → ERC20.approve(payee, amount)
Client → ERC20.transfer(payee, amount)
  ↓ POST /verify { txHash, agentId, text }
Server → RPC.getTransactionReceipt(txHash)
Server → Parse Transfer logs → Validate token/payee/amount
Server → Execute agent task → Return result
Server → (Optional) PaymentReceipt.recordPayment()
```

## Hackathon Submission Checklist

- ✅ Deployed contract addresses (Fuji) - see `submission.md`
- ✅ Demo transaction hash with Snowtrace links
- ✅ Localhost URLs for frontend and agent server
- ✅ EIP-8004 compliance documentation (`spec/eip-8004.md`)
- ✅ x402 header compliance with test client
- ✅ Trustless payment verification (ERC20 log parsing)
- ✅ Unit tests (8 Foundry tests) + E2E integration tests
- ⏳ Demo video (pending)


