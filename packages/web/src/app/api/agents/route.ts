import { NextResponse } from 'next/server';
import { ethers } from 'ethers';

// Server route that enumerates agents by scanning AgentRegistered events.
export async function GET() {
  try {
    const registryAddress = process.env.NEXT_PUBLIC_AGENTREGISTRY_ADDRESS as string;
    
    if (!registryAddress) {
      return NextResponse.json({ error: 'Missing AGENTREGISTRY_ADDRESS' }, { status: 500 });
    }

    // Use direct RPC call with fetch for better reliability
    const rpcPayload = {
      jsonrpc: '2.0',
      method: 'eth_getLogs',
      params: [{
        fromBlock: '0x2d6ef6e', // Deploy block
        toBlock: 'latest',
        address: registryAddress,
        topics: ['0x186c9e760261cf9d36dfc9a09ca598dbff789d7d4201868118b92d46e56dac80'] // AgentRegistered topic
      }],
      id: 1
    };

    const response = await fetch('https://api.avax-test.network/ext/bc/C/rpc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rpcPayload),
      timeout: 10000
    });

    if (!response.ok) {
      throw new Error(`RPC request failed: ${response.status}`);
    }

    const rpcResult = await response.json();
    
    if (rpcResult.error) {
      throw new Error(`RPC error: ${rpcResult.error.message}`);
    }

    const logs = rpcResult.result || [];
    const agents: { agentId: string; owner: string; metadataURI: string }[] = [];
    
    // Parse logs manually
    const iface = new ethers.utils.Interface([
      'event AgentRegistered(bytes32 indexed agentId, address owner, string metadataURI)'
    ]);
    
    for (const log of logs) {
      try {
        const parsed = iface.parseLog(log);
        agents.push({
          agentId: parsed.args.agentId,
          owner: parsed.args.owner.toLowerCase(),
          metadataURI: parsed.args.metadataURI
        });
      } catch (parseError) {
        console.error('Failed to parse log:', parseError);
      }
    }
    
    return NextResponse.json({ agents });
  } catch (e: any) {
    console.error('API error:', e);
    return NextResponse.json({ error: e?.message || 'Failed to fetch agents' }, { status: 500 });
  }
}


