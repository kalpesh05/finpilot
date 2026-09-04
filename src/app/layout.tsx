import React from 'react';
import './globals.css';
import Navbar from '@/components/Navbar';
import { getOrCreateDefaultTenant } from '@/lib/tenant';

export const metadata = {
  title: 'FinPilot — Open-Source FinOps & DevOps Autopilot for AWS',
  description: "Don't just see your cloud costs. Fix them. FinPilot is the autonomous FinOps & DevOps platform for AWS — anomaly detection, architecture cost maps, AI Copilot, Kubernetes FinOps, and 1-click autopilot fixes.",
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
              <span>FinPilot • Open-Source FinOps &amp; DevOps Autopilot</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
