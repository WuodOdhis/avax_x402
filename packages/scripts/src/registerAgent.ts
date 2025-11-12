// Register a demo agent in AgentRegistry. Requires: RPC, PRIVATE_KEY, AGENTREGISTRY_ADDRESS
import 'dotenv/config';
import { ethers } from 'ethers';
import fs from 'node:fs';
import path from 'node:path';

const AGENT_ID_STRING = process.argv[2] || 'summarizer';
const METADATA_URI = process.argv[3] || 'ipfs://agent-summarizer';
const METADATA_PATH = process.argv[4]; // optional local JSON to hash

async function main() {
  const rpc = process.env.RPC;
  const pk = process.env.PRIVATE_KEY;
  const registryAddress = process.env.AGENTREGISTRY_ADDRESS;
  if (!rpc || !pk || !registryAddress) {
    throw new Error('Missing RPC, PRIVATE_KEY, or AGENTREGISTRY_ADDRESS');
  }
  const provider = new ethers.providers.JsonRpcProvider(rpc);
  const wallet = new ethers.Wallet(pk, provider);

  const registryAbi = [
    'function registerAgent(bytes32 agentId, string metadataURI, bytes32 metadataHash) external',
    'event AgentRegistered(bytes32 indexed agentId, address owner, string metadataURI, bytes32 metadataHash)'
  ];
  const registry = new ethers.Contract(registryAddress, registryAbi, wallet);

  const agentId = ethers.utils.id(AGENT_ID_STRING);
  let metadataHash: string;
  if (METADATA_PATH && fs.existsSync(path.resolve(METADATA_PATH))) {
    const raw = fs.readFileSync(path.resolve(METADATA_PATH));
    metadataHash = ethers.utils.keccak256(raw);
  } else {
    metadataHash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes(METADATA_URI));
  }
  console.log('Registering agent:', AGENT_ID_STRING, '=>', agentId);
  console.log('metadataURI:', METADATA_URI);
  console.log('metadataHash:', metadataHash);
  const tx = await registry.registerAgent(agentId, METADATA_URI, metadataHash);
  console.log('tx hash:', tx.hash);
  await tx.wait();
  console.log('Agent registered.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


