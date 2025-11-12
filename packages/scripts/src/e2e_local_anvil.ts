// E2E skeleton using Anvil (local chain) to simulate the full x402 flow off-chain.
// Prereqs: foundry/anvil installed and in PATH.
// Usage:
//   pnpm --filter @hack2build/scripts e2e:anvil
import 'dotenv/config';
import { spawn, ChildProcess } from 'child_process';
import path from 'node:path';
import fs from 'node:fs';
import http from 'node:http';
import { ethers } from 'ethers';

function loadArtifact(name: string) {
  const root = path.resolve(__dirname, '../../../contracts/out', `${name}.sol`, `${name}.json`);
  const json = JSON.parse(fs.readFileSync(root, 'utf8'));
  return { abi: json.abi, bytecode: json.bytecode.object || json.bytecode };
}

async function waitForUrl(url: string, timeoutMs = 10000) {
  const start = Date.now();
  return new Promise<void>((resolve, reject) => {
    const tick = () => {
      const req = http.get(url, () => {
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) return reject(new Error('wait timeout'));
        setTimeout(tick, 300);
      });
      req.end();
    };
    tick();
  });
}

async function main() {
  // 1) Start anvil
  console.log('Starting anvil...');
  const anvil: ChildProcess = spawn('anvil', ['--port', '8545', '--chain-id', '31337'], { stdio: 'ignore' });
  process.on('exit', () => anvil.kill('SIGINT'));
  await new Promise((r) => setTimeout(r, 1500));

  // 2) Connect provider and deploy contracts
  const rpc = 'http://127.0.0.1:8545';
  // Anvil default test key
  const pk = process.env.PRIVATE_KEY || '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
  const provider = new ethers.providers.JsonRpcProvider(rpc);
  const wallet = new ethers.Wallet(pk, provider);
  const seller = (await wallet.getAddress()).toLowerCase();
  console.log('Seller wallet:', seller);

  const regArt = loadArtifact('AgentRegistry');
  const recArt = loadArtifact('PaymentReceipt');
  const usdcArt = loadArtifact('MockUSDC');

  const registry = await new ethers.ContractFactory(regArt.abi, regArt.bytecode, wallet).deploy();
  await registry.deployed();
  const receipt = await new ethers.ContractFactory(recArt.abi, recArt.bytecode, wallet).deploy();
  await receipt.deployed();
  const token = await new ethers.ContractFactory(usdcArt.abi, usdcArt.bytecode, wallet).deploy();
  await token.deployed();

  console.log('Registry:', registry.address);
  console.log('Receipt :', receipt.address);
  console.log('MockUSDC:', token.address);

  // Mint 10 USDC to payer
  await (await token.mint(seller, ethers.BigNumber.from('10000000'))).wait(); // 10 USDC (6 decimals)

  // 3) Start agent server on 4001 with local env
  console.log('Starting agent server on 4001...');
  const serverEnv = {
    ...process.env,
    PORT: '4001',
    RPC: rpc,
    AGENT_WALLET: seller,
    USDC: token.address,
    PAYMENT_RECEIPT_ADDRESS: receipt.address
  };
  const server = spawn('node', [path.resolve(__dirname, '../../../agent-server/dist/index.js')], {
    cwd: path.resolve(__dirname, '../../../agent-server'),
    env: serverEnv,
    stdio: 'ignore'
  });
  process.on('exit', () => server.kill('SIGINT'));
  await waitForUrl('http://127.0.0.1:4001/agent/summarizer').catch(() => {});

  // 4) Run x402 flow
  console.log('Fetching x402 headers...');
  const r = await fetch('http://127.0.0.1:4001/agent/summarizer');
  const body = await r.json();
  const price = ethers.BigNumber.from(body?.x402?.price || '10000');
  const payee = body?.x402?.payee as string;

  console.log('Approving and transferring...');
  await (await token.approve(payee, price)).wait();
  const tx = await token.transfer(payee, price);
  await tx.wait();
  console.log('Payment tx:', tx.hash);

  const verify = await fetch('http://127.0.0.1:4001/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ txHash: tx.hash, agentId: ethers.utils.id('summarizer'), text: 'hello world' })
  });
  const verifyJson = await verify.json();
  console.log('Verify:', verify.status, verifyJson);

  // Cleanup
  server.kill('SIGINT');
  anvil.kill('SIGINT');
}

main().catch((e) => {
  console.error('E2E error:', e);
  process.exit(1);
});


