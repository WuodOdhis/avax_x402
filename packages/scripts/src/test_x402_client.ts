// Simple client to exercise x402 headers and (optionally) verify a payment.
// Usage:
// 1) Headers only: pnpm --filter @hack2build/scripts test:x402 http://localhost:4000 summarizer
// 2) Full flow (after paying manually): pnpm --filter @hack2build/scripts test:x402 http://localhost:4000 summarizer <txHash>
import 'dotenv/config';
import { ethers } from 'ethers';

async function main() {
  const [baseUrl = 'http://localhost:4000', agentId = 'summarizer', txHash] = process.argv.slice(2);

  // Fetch x402 headers
  const r = await fetch(`${baseUrl}/agent/${agentId}`);
  console.log('HTTP status:', r.status, r.statusText);
  console.log('x402-price:', r.headers.get('x402-price'));
  console.log('x402-currency:', r.headers.get('x402-currency'));
  console.log('x402-token:', r.headers.get('x402-token'));
  console.log('x402-payee:', r.headers.get('x402-payee'));
  console.log('x402-pay-endpoint:', r.headers.get('x402-pay-endpoint'));
  console.log('x402-chain-id:', r.headers.get('x402-chain-id'));
  const body = await r.json().catch(() => ({}));
  console.log('body:', body);

  if (!txHash) {
    console.log('No txHash provided; headers check complete.');
    return;
  }

  // Verify an existing tx (assumes server RPC is set properly)
  const verify = await fetch(`${baseUrl}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ txHash, agentId, text: 'hello world' })
  });
  const verifyJson = await verify.json();
  console.log('verify status:', verify.status, verify.statusText);
  console.log('verify json:', verifyJson);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


