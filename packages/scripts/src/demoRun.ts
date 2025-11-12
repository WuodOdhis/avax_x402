// Demo: record a payment receipt on-chain (optional) after a simulated payment.
// Requires: RPC, PRIVATE_KEY, PAYMENTRECEIPT_ADDRESS, AGENT_WALLET, AMOUNT (optional), TX_HASH (optional)
import 'dotenv/config';
import { ethers } from 'ethers';

async function main() {
  const rpc = process.env.RPC;
  const pk = process.env.PRIVATE_KEY;
  const receiptAddress = process.env.PAYMENTRECEIPT_ADDRESS;
  const payee = process.env.AGENT_WALLET;
  if (!rpc || !pk || !receiptAddress || !payee) {
    throw new Error('Missing RPC, PRIVATE_KEY, PAYMENTRECEIPT_ADDRESS, or AGENT_WALLET');
    }
  const amount = process.env.AMOUNT ? ethers.BigNumber.from(process.env.AMOUNT) : ethers.BigNumber.from(1_000_000); // 1 USDC.e default
  const txHash = process.env.TX_HASH || '0xSIMULATED_TX_HASH';

  const provider = new ethers.providers.JsonRpcProvider(rpc);
  const wallet = new ethers.Wallet(pk, provider);

  const abi = ['function recordPayment(address payee, uint256 amount, string txHash) external'];
  const receipt = new ethers.Contract(receiptAddress, abi, wallet);

  console.log('Recording receipt => payee:', payee, 'amount:', amount.toString(), 'txHash:', txHash);
  const tx = await receipt.recordPayment(payee, amount, txHash);
  console.log('tx hash:', tx.hash);
  await tx.wait();
  console.log('Receipt recorded.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


