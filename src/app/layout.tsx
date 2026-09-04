import React from 'react';
import './globals.css';
import Navbar from '@/components/Navbar';
import { getOrCreateDefaultTenant } from '@/lib/tenant';

export const metadata = {
  title: 'AWS Manager - FinOps & DevOps Decision Platform',
  description: 'Zero-credential, read-only AWS Cost Analyzer and Performance-Optimizing DevOps Platform.',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let connectionStatus = 'disconnected';
  let isDemoMode = false;
  let supportTier = 'unknown';

  try {
    const tenant = await getOrCreateDefaultTenant();
    const conn = tenant?.awsConnections?.find((a) => a.isDefault) || tenant?.awsConnections?.[0];
    if (conn) {
      connectionStatus = conn.connectionStatus;
      isDemoMode = conn.isDemoMode;
      supportTier = conn.supportTier;
    }
  } catch (err) {
    console.error('Failed to load tenant in RootLayout:', err);
  }

  return (
    <html lang="en" className="dark">
      <body className="bg-gray-950 text-gray-100 min-h-screen flex flex-col antialiased selection:bg-blue-600 selection:text-white">
        <Navbar
          connectionStatus={connectionStatus}
          isDemoMode={isDemoMode}
          supportTier={supportTier}
        />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
        <footer className="border-t border-gray-900 bg-gray-950 py-6 text-center text-xs text-gray-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-2">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>100% Read-Only Zero-Credential Architecture &bull; Temporary STS Sessions &bull; Scoped IAM Roles</span>
            </div>
            <div>
              <span>AWS Manager Platform &bull; Phase 1 MVP</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
