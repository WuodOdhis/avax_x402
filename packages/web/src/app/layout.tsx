import '../styles/globals.css';
import React from 'react';

export const metadata = {
  title: 'Hack2Build AI Payments',
  description: 'x402 + EIP-8004 Payments on Avalanche Fuji'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen">
          <header className="border-b bg-white">
            <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
              <h1 className="text-xl font-semibold">hack2build-ai-payments</h1>
              <a className="text-sm text-blue-600" href="https://docs.avax.network/" target="_blank" rel="noreferrer">
                Avalanche Docs
              </a>
            </div>
          </header>
          <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
        </div>
      </body>
    </html>
  );
}


