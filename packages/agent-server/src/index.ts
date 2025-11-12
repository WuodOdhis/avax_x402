// Express-based x402 agent server (seller). Returns HTTP 402 for unpaid access and verifies payments via RPC.
import 'dotenv/config';
import express, { Request, Response } from 'express';
import bodyParser from 'body-parser';
import { ethers } from 'ethers';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Simple built-in tasks for MVP
function summarize(text: string): string {
  const clean = (text || '').trim();
  if (!clean) return 'No text provided.';
  const parts = clean.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ');
  return parts.length ? parts : clean.slice(0, 200);
}

function sentiment(text: string): string {
  const clean = (text || '').toLowerCase();
  if (!clean) return 'neutral';
  const positives = ['good','great','excellent','happy','love','fast','win','awesome','nice','cool'];
  const negatives = ['bad','terrible','awful','sad','hate','slow','lose','bug','broken','angry'];
  const p = positives.reduce((acc, w) => acc + (clean.includes(w) ? 1 : 0), 0);
  const n = negatives.reduce((acc, w) => acc + (clean.includes(w) ? 1 : 0), 0);
  if (p > n) return 'positive';
  if (n > p) return 'negative';
  return 'neutral';
}

const TASKS: Record<string, (input: string) => string> = {
  summarizer: summarize,
  sentiment: sentiment
};

// Map on-chain agent IDs (keccak256 of the name) to task names
const AGENT_ID_TO_TASK: Record<string, string> = {
  [ethers.utils.id('summarizer')]: 'summarizer',
  [ethers.utils.id('sentiment')]: 'sentiment'
};

const PAYEE = process.env.AGENT_WALLET as string;
const USDC_ADDRESS = process.env.USDC as string;
const RPC_URL = process.env.RPC as string;
const PORT = Number(process.env.PORT || 4000);
const PAYMENT_RECEIPT_ADDRESS = process.env.PAYMENT_RECEIPT_ADDRESS as string | undefined;

if (!PAYEE || !RPC_URL) {
  throw new Error('AGENT_WALLET and RPC must be set');
}

const provider = new ethers.providers.JsonRpcProvider(RPC_URL);

// Optional on-chain receipt logger
const paymentReceiptAbi = ['function recordPayment(address payee, uint256 amount, string txHash) external'];
let paymentReceipt: ethers.Contract | undefined;
if (PAYMENT_RECEIPT_ADDRESS) {
  paymentReceipt = new ethers.Contract(PAYMENT_RECEIPT_ADDRESS, paymentReceiptAbi, provider);
}

// Returns an x402 payment request describing how to pay
app.get('/agent/:id', (req: Request, res: Response) => {
  const price = '10000'; // 0.01 USDC.e (6 decimals)
  // If the incoming id is a keccak hash, map it to a known task
  const task = AGENT_ID_TO_TASK[req.params.id] || (TASKS[req.params.id] ? req.params.id : 'summarizer');
  // x402 headers for interoperability
  res.set('Content-Type', 'application/json');
  res.set('x402-price', price);
  res.set('x402-currency', 'USDC.e');
  res.set('x402-token', USDC_ADDRESS || '');
  res.set('x402-payee', PAYEE || '');
  res.set('x402-pay-endpoint', '/verify');
  res.set('x402-chain-id', '43113');
  res.status(402).json({
    error: 'Payment Required',
    x402: {
      price,
      currency: 'USDC.e',
      tokenAddress: USDC_ADDRESS,
      payee: PAYEE,
      pay_endpoint: `/verify`,
      task
    }
  });
});

// Verifies a payment transaction hash. Optionally logs a receipt on-chain.
app.post('/verify', async (req: Request, res: Response) => {
  try {
    const { txHash, agentId, text } = req.body || {};
    if (!txHash || typeof txHash !== 'string') {
      return res.status(400).json({ verified: false, error: 'Missing txHash' });
    }
    const receipt = await provider.getTransactionReceipt(txHash);
    if (!receipt || receipt.status !== 1) {
      return res.status(400).json({ verified: false, error: 'Transaction not found or failed' });
    }
    // Minimal confirmations for demo robustness
    const currentBlock = await provider.getBlockNumber();
    const confirmations = receipt.blockNumber ? (currentBlock - receipt.blockNumber) : 0;
    if (confirmations < 1) {
      // optional: enforce >= 1 confirmations
    }

    // Trustless verification: parse ERC20 Transfer logs and validate token/payee/amount
    const requiredAmount = '10000'; // 0.01 USDC.e
    const erc20Iface = new ethers.utils.Interface([
      'event Transfer(address indexed from, address indexed to, uint256 value)'
    ]);
    const transferTopic = erc20Iface.getEventTopic('Transfer');
    let foundValidPayment = false;

    for (const log of receipt.logs || []) {
      if (USDC_ADDRESS && log.address.toLowerCase() !== USDC_ADDRESS.toLowerCase()) continue;
      if (!log.topics || log.topics.length < 3 || log.topics[0] !== transferTopic) continue;
      try {
        const parsed = erc20Iface.parseLog(log);
        const to = (parsed.args.to as string).toLowerCase();
        const value = parsed.args.value as ethers.BigNumber;
        if (to === PAYEE.toLowerCase() && value.gte(ethers.BigNumber.from(requiredAmount))) {
          foundValidPayment = true;
          break;
        }
      } catch {
        // ignore non-matching logs
      }
    }
    if (!foundValidPayment) {
      return res.status(400).json({
        verified: false,
        error: 'Payment log not found for expected token/payee/amount'
      });
    }
    // Optional: record proof to PaymentReceipt (requires a signer)
    if (paymentReceipt) {
      // Use a signer if PRIVATE_KEY is available; otherwise skip
      const pk = process.env.PRIVATE_KEY;
      if (pk) {
        const signer = new ethers.Wallet(pk, provider);
        const writable = paymentReceipt.connect(signer);
        // NOTE: Amount and payee are not derivable from ERC20 transfer logs reliably here without parsing logs,
        // so clients can re-send the amount and payee if deeper verification is desired. For MVP, just store txHash + static amount.
        const amount = ethers.BigNumber.from('10000');
        const tx = await writable.recordPayment(PAYEE, amount, txHash);
        await tx.wait();
      }
    }
    // Resolve task by keccak agentId or direct name
    const taskName = AGENT_ID_TO_TASK[agentId] || (TASKS[agentId] ? agentId : 'summarizer');
    const result = TASKS[taskName](typeof text === 'string' ? text : '');
    return res.json({
      verified: true,
      message: 'Payment verified. Executing agent task...',
      task: taskName,
      result
    });
  } catch (e: any) {
    return res.status(500).json({ verified: false, error: e?.message || 'Internal error' });
  }
});

app.listen(PORT, () => {
  console.log(`Agent server running on port ${PORT}`);
});


