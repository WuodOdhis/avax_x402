// Deploy AgentRegistry and PaymentReceipt using ethers v5 and Foundry build artifacts.
// Requires: RPC, PRIVATE_KEY env vars. Make sure `pnpm build:contracts` has been run.
import 'dotenv/config';
import { ethers } from 'ethers';
import path from 'node:path';
import fs from 'node:fs';

function loadArtifact(name: string) {
  const root = path.resolve(__dirname, '..', '..', 'contracts', 'out', `${name}.sol`, `${name}.json`);
  const json = JSON.parse(fs.readFileSync(root, 'utf8'));
  return { abi: json.abi, bytecode: json.bytecode.object || json.bytecode };
}

async function main() {
  const rpc = process.env.RPC;
  const pk = process.env.PRIVATE_KEY;
  if (!rpc || !pk) throw new Error('Missing RPC or PRIVATE_KEY');
  const provider = new ethers.providers.JsonRpcProvider(rpc);
  const wallet = new ethers.Wallet(pk, provider);

  console.log('Deployer:', await wallet.getAddress());

  const registryArtifact = loadArtifact('AgentRegistry');
  const registryFactory = new ethers.ContractFactory(registryArtifact.abi, registryArtifact.bytecode, wallet);
  const registry = await registryFactory.deploy();
  console.log('AgentRegistry deploying tx:', registry.deployTransaction.hash);
  await registry.deployed();
  console.log('AgentRegistry deployed at:', registry.address);

  const receiptArtifact = loadArtifact('PaymentReceipt');
  const receiptFactory = new ethers.ContractFactory(receiptArtifact.abi, receiptArtifact.bytecode, wallet);
  const paymentReceipt = await receiptFactory.deploy();
  console.log('PaymentReceipt deploying tx:', paymentReceipt.deployTransaction.hash);
  await paymentReceipt.deployed();
  console.log('PaymentReceipt deployed at:', paymentReceipt.address);

  console.log('--- Save these to your envs ---');
  console.log('AGENTREGISTRY_ADDRESS=', registry.address);
  console.log('PAYMENTRECEIPT_ADDRESS=', paymentReceipt.address);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


