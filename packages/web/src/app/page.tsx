"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';

type Agent = { agentId: string; owner: string; metadataURI: string };

export default function HomePage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/agents', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load agents');
        setAgents(data.agents || []);
      } catch (e: any) {
        setError(e?.message || 'Error loading agents');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Agents</h2>
        <p className="text-sm text-neutral-600">
          Reading from AgentRegistry events on Avalanche Fuji.
        </p>
      </div>
      {loading && <div>Loading agents...</div>}
      {error && <div className="text-red-600">{error}</div>}
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {agents.map((a) => (
          <li key={a.agentId} className="rounded border bg-white p-4">
            <div className="text-xs text-neutral-500 break-all mb-2">ID: {a.agentId}</div>
            <div className="text-xs text-neutral-500 break-all">Owner: {a.owner}</div>
            <div className="text-xs text-neutral-500 break-all">Meta: {a.metadataURI}</div>
            <div className="mt-4">
              <Link href={`/agent/${a.agentId}`} className="inline-block rounded bg-blue-600 px-3 py-2 text-white text-sm">
                Run Agent
              </Link>
            </div>
          </li>
        ))}
        {!loading && agents.length === 0 && (
          <li className="text-neutral-600">No agents found. Deploy and register a demo agent.</li>
        )}
      </ul>
    </div>
  );
}


