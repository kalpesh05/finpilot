import React from 'react';
import './globals.css';
import AppShell from '@/components/AppShell';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getOptionalSession } from '@/lib/auth';

export const metadata = {
  title: 'FinPilot — FinOps & DevOps Decision Platform',
  description: 'Zero-credential, read-only AWS Cost Analyzer and Performance-Optimizing DevOps Platform.',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getOptionalSession();
  let connectionStatus = 'disconnected';
  let isDemoMode = false;
  let supportTier = 'unknown';

  if (session) {
    try {
      const tenant = await getOrCreateDefaultTenant();
      const conn = tenant?.awsConnections?.find((a: any) => a.isDefault) || tenant?.awsConnections?.[0];
      if (conn) {
        connectionStatus = conn.connectionStatus;
        isDemoMode = conn.isDemoMode;
        supportTier = conn.supportTier;
      }
    } catch (err) {
      // Unauthenticated visitor or static build pre-rendering: defaults safely to disconnected
    }
  }

  return (
    <html lang="en" className="dark">
      <body className="antialiased selection:bg-blue-600 selection:text-white">
        <AppShell
          connectionStatus={connectionStatus}
          isDemoMode={isDemoMode}
          supportTier={supportTier}
          isAuthenticated={Boolean(session)}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
