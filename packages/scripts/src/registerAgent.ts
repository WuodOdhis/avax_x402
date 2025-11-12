// Register a demo agent in AgentRegistry. Requires: RPC, PRIVATE_KEY, AGENTREGISTRY_ADDRESS
import 'dotenv/config';
import { ethers } from 'ethers';

const AGENT_ID_STRING = process.argv[2] || 'summarizer';
const METADATA_URI = process.argv[3] || 'ipfs://agent-summarizer';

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
    'function registerAgent(bytes32 agentId, string metadataURI) external',
    'event AgentRegistered(bytes32 indexed agentId, address owner, string metadataURI)'
  ];
  const registry = new ethers.Contract(registryAddress, registryAbi, wallet);

  const agentId = ethers.utils.id(AGENT_ID_STRING);
  console.log('Registering agent:', AGENT_ID_STRING, '=>', agentId);
  const tx = await registry.registerAgent(agentId, METADATA_URI);
  console.log('tx hash:', tx.hash);
  await tx.wait();
  console.log('Agent registered.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


