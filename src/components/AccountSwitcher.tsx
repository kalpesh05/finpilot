'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, Check, Plus, Shield, Layers } from 'lucide-react';
import Link from 'next/link';

interface AccountOption {
  id: string;
  accountName: string;
  awsAccountId: string | null;
  isDefault: boolean;
  status: string;
  isDemoMode: boolean;
}

export default function AccountSwitcher() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadAccounts() {
      try {
        const res = await fetch('/api/accounts');
        const json = await res.json();
        if (json.accounts) {
          setAccounts(json.accounts);
        }
      } catch (err) {
        console.error('Failed to load accounts:', err);
      }
    }
    loadAccounts();
  }, []);

  const activeAccount = accounts.find((a) => a.isDefault) || accounts[0];

  const handleSelect = async (accountId: string) => {
    setLoading(true);
    setIsOpen(false);
    try {
      await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId, action: 'set_default' }),
      });
      router.refresh();
      window.location.reload();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!activeAccount) {
    return null;
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-200 transition-colors"
      >
        <div className="w-2 h-2 rounded-full bg-emerald-400" />
        <span className="font-medium max-w-[130px] truncate">
          {activeAccount.accountName || 'Primary Account'}
        </span>
        {activeAccount.awsAccountId && (
          <span className="font-mono text-[10px] text-slate-400 hidden lg:inline">
            ({activeAccount.awsAccountId.slice(-4)})
          </span>
        )}
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute left-0 mt-1.5 w-64 rounded-xl bg-slate-950 border border-slate-800 shadow-2xl z-50 p-1.5 text-xs">
            <div className="px-2.5 py-1.5 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
              Connected AWS Accounts ({accounts.length})
            </div>

            <div className="space-y-1">
              {accounts.map((acc) => (
                <button
                  key={acc.id}
                  onClick={() => handleSelect(acc.id)}
                  disabled={acc.isDefault}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-colors ${
                    acc.isDefault
                      ? 'bg-blue-600/15 text-blue-300 font-semibold'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                  }`}
                >
                  <div className="truncate">
                    <div className="font-medium truncate">{acc.accountName}</div>
                    <div className="font-mono text-[10px] text-slate-500">
                      ID: {acc.awsAccountId || 'Demo Account'}
                    </div>
                  </div>
                  {acc.isDefault && <Check className="w-3.5 h-3.5 text-blue-400 shrink-0 ml-2" />}
                </button>
              ))}
            </div>

            <div className="pt-1 mt-1 border-t border-slate-800/80">
              <Link
                href="/connect"
                onClick={() => setIsOpen(false)}
                className="flex items-center space-x-2 px-2.5 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-blue-400" />
                <span>Connect Another AWS Account</span>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
