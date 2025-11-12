"use client";
import React, { useCallback, useMemo, useState } from 'react';
import { ethers } from 'ethers';
import { ERC20_ABI } from '../../../lib/erc20';

function useEthers() {
  const getProvider = useCallback(() => {
    if (typeof window === 'undefined' || !(window as any).ethereum) return null;
    // Use 'any' network to avoid UNPREDICTABLE_GAS_LIMIT and network change race errors
    return new ethers.providers.Web3Provider((window as any).ethereum, 'any');
  }, []);

  const connect = useCallback(async () => {
    const provider = getProvider();
    if (!provider) throw new Error('No wallet found. Please install MetaMask.');
    
    // Request accounts
    await provider.send('eth_requestAccounts', []);
    
    // Check network and switch to Fuji if needed
    const network = await provider.getNetwork();
    if (network.chainId !== 43113) {
      try {
        await provider.send('wallet_switchEthereumChain', [{ chainId: '0xa869' }]);
      } catch (switchError: any) {
        // If network doesn't exist, add it
        if (switchError.code === 4902) {
          await provider.send('wallet_addEthereumChain', [{
            chainId: '0xa869',
            chainName: 'Avalanche Fuji Testnet',
            nativeCurrency: { name: 'AVAX', symbol: 'AVAX', decimals: 18 },
            rpcUrls: ['https://api.avax-test.network/ext/bc/C/rpc'],
            blockExplorerUrls: ['https://testnet.snowtrace.io/']
          }]);
        } else {
          throw switchError;
        }
      }
      
      // Wait a bit for network switch to complete
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Create a fresh provider after network switch
      const newProvider = new ethers.providers.Web3Provider((window as any).ethereum, 'any');
      return newProvider.getSigner();
    }
    
    return provider.getSigner();
  }, [getProvider]);

  return { getProvider, connect };
}

export default function AgentPage({ params }: { params: { id: string } }) {
  const agentId = params.id;
  const { connect } = useEthers();
  const [status, setStatus] = useState<string>('');
  const [txHash, setTxHash] = useState<string>('');
  const [resultText, setResultText] = useState<string>('');
  const [inputText, setInputText] = useState<string>('');

  const config = useMemo(() => {
    return {
      server: process.env.NEXT_PUBLIC_AGENT_SERVER_URL || 'http://localhost:4000',
      usdc: process.env.NEXT_PUBLIC_USDC_ADDRESS as string
    };
  }, []);

  const runAgent = useCallback(async () => {
    try {
      setStatus('Fetching payment requirement...');
      const resp = await fetch(`${config.server}/agent/${agentId}`, { cache: 'no-store' });
      if (resp.status !== 402) {
        const data = await resp.json().catch(() => ({}));
        setStatus(data?.message || 'Agent did not require payment. Done.');
        return;
      }
      const body = await resp.json();
      const { price, payee } = body.x402;
      if (!config.usdc) throw new Error('USDC address is not configured');

      setStatus('Connecting wallet...');
      const signer = await connect();
      const token = new ethers.Contract(config.usdc, ERC20_ABI, signer);
      const from = await signer.getAddress();
      const priceBN = ethers.BigNumber.from(price);
      // Check allowance and approve if needed
      setStatus('Checking allowance...');
      const currentAllowance: ethers.BigNumber = await token.allowance(from, payee);
      if (currentAllowance.lt(priceBN)) {
        setStatus('Approving USDC.e...');
        const approveTx = await token.approve(payee, priceBN);
        await approveTx.wait();
      }

      setStatus('Sending payment...');
      const tx = await token.transfer(payee, priceBN);
      setTxHash(tx.hash);
      await tx.wait();
      setStatus('Payment confirmed. Verifying...');

      const ver = await fetch(`${config.server}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ txHash: tx.hash, agentId, text: inputText })
      });
      const result = await ver.json();
      if (!ver.ok || !result.verified) {
        throw new Error(result?.error || 'Verification failed');
      }
      setStatus(result?.message || 'Verified');
      setResultText(result?.result || '');
    } catch (e: any) {
      setStatus(`Error: ${e?.message || 'Unknown error'}`);
    }
  }, [agentId, connect, config.usdc, config.server, inputText]);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Agent</h2>
      <div className="text-xs text-neutral-500 break-all">ID: {agentId}</div>
      <textarea
        className="w-full rounded border p-2 text-sm"
        rows={5}
        placeholder="Enter text (summarizer/sentiment)"
        value={inputText}
        onChange={(e) => setInputText(e.target.value)}
      />
      <button
        onClick={runAgent}
        className="rounded bg-blue-600 text-white px-4 py-2 text-sm hover:bg-blue-700"
      >
        Run Agent
      </button>
      {!!status && (
        <div className="rounded border bg-white p-3 text-sm">
          <div className="font-medium mb-1">Status</div>
          <div className="text-neutral-700">{status}</div>
          {!!txHash && (
            <div className="text-xs mt-2 break-all">
              txHash: {txHash}
            </div>
          )}
        </div>
      )}
      {!!resultText && (
        <div className="rounded border bg-white p-3 text-sm">
          <div className="font-medium mb-1">Result</div>
          <div className="text-neutral-700 whitespace-pre-wrap">{resultText}</div>
        </div>
      )}
    </div>
  );
}


