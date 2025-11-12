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
- AgentRegistry: `0x00Df8e84CA792796092CEcFDc2c7cC241DD123bD`
  - [View on Snowtrace](https://testnet.snowtrace.io/address/0x00Df8e84CA792796092CEcFDc2c7cC241DD123bD)
- PaymentReceipt: `0x339b4Ee0c9873c02A883BA1Bedfdc601635F1AE2`
  - [View on Snowtrace](https://testnet.snowtrace.io/address/0x339b4Ee0c9873c02A883BA1Bedfdc601635F1AE2)

## Demo Transaction Hash
- Payment tx: `0x3c2861867dca89fc29a53f82c2f55585756aea35098c3d26fa748db170b5e62a`
  - [View on Snowtrace](https://testnet.snowtrace.io/tx/0x3c2861867dca89fc29a53f82c2f55585756aea35098c3d26fa748db170b5e62a)
- This transaction demonstrates a successful USDC.e payment followed by x402 verification and agent task execution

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

## Testing & Quality Assurance
- ✅ **Unit Tests**: 8 Foundry tests covering `AgentRegistry` (3) and `PaymentReceipt` (5)
- ✅ **x402 Compliance**: Standalone client (`scripts/test_x402_client.ts`) validates headers
- ✅ **E2E Integration**: Local Anvil script (`scripts/e2e_local_anvil.ts`) simulates full payment flow
- ✅ **Trustless Verification**: Server parses ERC20 Transfer logs to validate token/payee/amount
- ✅ **Frontend UX**: Balance checks, approval flow, detailed error messages, wallet rejection handling

Run tests:
```bash
pnpm test:contracts                                    # Foundry unit tests
pnpm --filter @hack2build/scripts test:x402 http://localhost:4000 summarizer  # x402 headers
pnpm --filter @hack2build/scripts e2e:anvil           # Full E2E simulation
```

## Demo Video & Screenshots
- Coming soon (pending final deployment)

## Future Roadmap
- Indexer for agents and receipts (PostgreSQL + subgraph or Foundry script)
- Richer agent metadata and reputation mechanisms
- Multi-currency support and dynamic pricing
- Signature-based meta-transactions to reduce UX friction
- Gasless approvals using EIP-2612 permit signatures


