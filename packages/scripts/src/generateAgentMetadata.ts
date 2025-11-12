// Generate an example EIP-8004-like metadata JSON for an agent and print keccak256 hash.
// Usage: pnpm --filter @hack2build/scripts genmeta summarizer http://localhost:4000 USDC.e 0x5425... 43113 10000
import fs from 'node:fs';
import path from 'node:path';
import { ethers } from 'ethers';

async function main() {
  const [agentName = 'summarizer', baseUrl = 'http://localhost:4000', currency = 'USDC.e', token = '0x5425890298aed601595a70AB815c96711a31Bc65', chainIdStr = '43113', price = '10000'] = process.argv.slice(2);
  const agentId = ethers.utils.id(agentName);
  const chainId = parseInt(chainIdStr, 10);
  const json = {
    schema: 'eip-8004-agent-metadata@1',
    name: agentName[0].toUpperCase() + agentName.slice(1),
    agentId,
    version: '0.1.0',
    description: agentName === 'summarizer' ? 'Summarizes text into 1-2 sentences.' : 'Simple sentiment classifier.',
    capabilities: agentName === 'summarizer' ? ['summarize:text'] : ['sentiment:text'],
    runtime: { payEndpoint: '/verify', http402: true },
    payments: { currency, token, chainId, price, unit: 'wei(6)' },
    server: { baseUrl }
  };
  const outDir = path.resolve(__dirname, '../metadata');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, `${agentName}.json`);
  const encoded = Buffer.from(JSON.stringify(json, null, 2));
  fs.writeFileSync(outPath, encoded);
  const hash = ethers.utils.keccak256(encoded);
  console.log('metadata path:', outPath);
  console.log('keccak256 hash:', hash);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


