# Hack2Build Submission - hack2build-ai-payments

## Project
- Name: hack2build-ai-payments
- Stack: pnpm workspaces (monorepo), Foundry, TypeScript/Node, Next.js 14, ethers.js, Express, Avalanche Fuji

## Problem Solved
Enable metered AI agent access using an HTTP 402 + x402 flow with on-chain verification and optional on-chain receipts, demonstrating an application of EIP-8004-style payment gating for web services on Avalanche.

## How x402 + EIP-8004 Are Implemented
- Client requests `/agent/:id`, server responds `402 Payment Required` and returns `x402` metadata:
  - price, currency (USDC.e), payee address, pay endpoint
- Client executes ERC20 `transfer(payee, price)` via wallet.
- Client POSTs `/verify { txHash }`.
- Server verifies receipt via RPC and can log an on-chain receipt in `PaymentReceipt`.

## Contracts (Fuji)
- AgentRegistry: `AGENTREGISTRY_ADDRESS = 0x...`
- PaymentReceipt: `PAYMENTRECEIPT_ADDRESS = 0x...`
(Fill after deployment)

## Demo Transaction Hash
- Example: `0x...` (Fill after running the flow)

## Local URLs
- Frontend: http://localhost:3000
- Agent Server: http://localhost:4000

## Architecture Diagram (Text)
- Web (Next.js)
  - Reads `AgentRegistered` events to list agents
  - Runs agent flow: 402 → ERC20 transfer → verify
- Agent Server (Express)
  - 402 + x402 server
  - Verifies payment via RPC
  - Optional on-chain receipt in `PaymentReceipt`
- Contracts (Foundry)
  - AgentRegistry (agent metadata + reputation)
  - PaymentReceipt (immutable record of payments)
- Scripts (TS)
  - Deploy, Register demo agent, Demo receipt

## Future Roadmap
- Indexer for agents and receipts (PostgreSQL + subgraph or Foundry script)
- Richer agent metadata and reputation mechanisms
- Multi-currency support and dynamic pricing
- Signature-based meta-transactions to reduce UX friction
- On-chain proof linking ERC20 transfer event parsing (amount/payee validation)


