'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  Check,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  X,
  Loader2,
  Settings as SettingsIcon,
  Shield,
  Sparkles,
  FolderTree,
} from 'lucide-react';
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

  // Inline rename state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [renaming, setRenaming] = useState(false);

  // Inline delete confirm state
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadAccounts = useCallback(async () => {
    try {
      const res = await fetch('/api/accounts');
      const json = await res.json();
      if (json.accounts && Array.isArray(json.accounts)) {
        setAccounts(json.accounts);
      }
    } catch (err) {
      console.error('Failed to load accounts:', err);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  // Re-fetch whenever dropdown opens to ensure 100% fresh data
  useEffect(() => {
    if (isOpen) {
      loadAccounts();
    } else {
      setEditingId(null);
      setDeletingId(null);
    }
  }, [isOpen, loadAccounts]);

  // Listen for custom event from connect wizard
  useEffect(() => {
    const handleUpdated = () => {
      loadAccounts();
    };
    window.addEventListener('finpilot-accounts-updated', handleUpdated);
    return () => window.removeEventListener('finpilot-accounts-updated', handleUpdated);
  }, [loadAccounts]);

  // Single active account guarantee: exactly one account is active
  const activeAccount = accounts.find((a) => a.isDefault) || accounts[0];
  const activeAccountId = activeAccount?.id;

  const handleSelect = async (accountId: string) => {
    if (accountId === activeAccountId) return;
    setLoading(true);
    try {
      await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId, action: 'set_default' }),
      });
      setIsOpen(false);
      // Hard refresh to reload all server context cleanly for the new account
      window.location.reload();
    } catch (err) {
      console.error('Failed to switch account:', err);
      setLoading(false);
    }
  };

  const handleStartRename = (e: React.MouseEvent, acc: AccountOption) => {
    e.stopPropagation();
    setDeletingId(null);
    setEditingId(acc.id);
    setEditName(acc.accountName);
  };

  const handleSaveRename = async (e: React.MouseEvent, accountId: string) => {
    e.stopPropagation();
    if (!editName.trim()) return;
    setRenaming(true);
    try {
      await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId, action: 'rename', accountName: editName.trim() }),
      });
      setAccounts((prev) =>
        prev.map((a) => (a.id === accountId ? { ...a, accountName: editName.trim() } : a))
      );
      setEditingId(null);
    } catch (err) {
      console.error('Rename failed:', err);
    } finally {
      setRenaming(false);
    }
  };

  const handleStartDelete = (e: React.MouseEvent, accountId: string) => {
    e.stopPropagation();
    setEditingId(null);
    setDeletingId(accountId);
  };

  const handleConfirmDelete = async (e: React.MouseEvent, accountId: string) => {
    e.stopPropagation();
    setIsDeleting(true);
    try {
      const res = await fetch('/api/accounts', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId }),
      });
      const data = await res.json();

      if (accountId === activeAccountId) {
        // Deleted active account; reload to reflect new active account
        window.location.reload();
      } else {
        // Removed inactive account; update local state
        setAccounts((prev) => prev.filter((a) => a.id !== accountId));
        setDeletingId(null);
      }
    } catch (err) {
      console.error('Failed to delete account:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!activeAccount) {
    return (
      <Link
        href="/connect"
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-medium transition-all shadow-sm group"
        title="No AWS Account Connected. Click to connect via IAM Role or Direct Credentials."
      >
        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
        <span className="truncate max-w-[150px]">Connect AWS Account</span>
      </Link>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-200 transition-colors shadow-sm"
        title="Switch or manage connected AWS accounts"
      >
        <div
          className={`w-2 h-2 rounded-full ${
            activeAccount.isDemoMode ? 'bg-amber-400' : 'bg-emerald-400'
          }`}
        />
        <span className="font-semibold max-w-[130px] truncate text-slate-100">
          {activeAccount.accountName || 'Primary Account'}
        </span>
        {activeAccount.awsAccountId ? (
          <span className="font-mono text-[10px] text-slate-400 hidden lg:inline bg-slate-800/80 px-1 py-0.5 rounded border border-slate-700/60">
            {activeAccount.awsAccountId.slice(-4)}
          </span>
        ) : (
          <span className="text-[10px] text-amber-400 font-semibold hidden lg:inline">
            (Demo)
          </span>
        )}
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute left-0 mt-1.5 w-72 sm:w-80 rounded-xl bg-slate-950 border border-slate-800 shadow-2xl z-50 p-2 text-xs">
            <div className="flex items-center justify-between px-2 py-1 mb-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Connected AWS Accounts ({accounts.length})
              </span>
              <span className="text-[10px] text-slate-500 font-medium">
                1 active at a time
              </span>
            </div>

            <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
              {accounts.map((acc) => {
                const isSelected = acc.id === activeAccountId;
                const isEditing = editingId === acc.id;
                const isConfirmingDelete = deletingId === acc.id;

                return (
                  <div
                    key={acc.id}
                    className={`group relative rounded-lg border transition-all ${
                      isSelected
                        ? 'bg-blue-950/40 border-blue-500/40 text-blue-200 shadow-sm'
                        : 'bg-slate-900/60 border-slate-800/80 text-slate-300 hover:bg-slate-900 hover:border-slate-700'
                    }`}
                  >
                    {isConfirmingDelete ? (
                      /* Disconnect Confirmation Row */
                      <div className="p-2.5 flex items-center justify-between bg-rose-950/40 border border-rose-800/60 rounded-lg text-xs">
                        <div className="truncate mr-2">
                          <span className="text-rose-200 font-medium block truncate">
                            Remove &ldquo;{acc.accountName}&rdquo;?
                          </span>
                          <span className="text-[10px] text-rose-300/80 block">
                            Only removes from FinPilot. AWS cloud resources are 100% untouched.
                          </span>
                        </div>
                        <div className="flex items-center space-x-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleConfirmDelete(e, acc.id)}
                            disabled={isDeleting}
                            className="px-2 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded text-[11px] font-bold transition-colors"
                          >
                            {isDeleting ? 'Removing...' : 'Remove'}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingId(null);
                            }}
                            className="p-1 text-slate-400 hover:text-white rounded"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : isEditing ? (
                      /* Inline Rename Form */
                      <div className="p-2 flex items-center space-x-1.5">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveRename(e as any, acc.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          className="flex-1 px-2 py-1 bg-slate-950 border border-blue-500 rounded text-xs text-white focus:outline-none"
                          placeholder="Account nickname"
                        />
                        <button
                          type="button"
                          onClick={(e) => handleSaveRename(e, acc.id)}
                          disabled={renaming}
                          className="p-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded"
                          title="Save nickname"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingId(null);
                          }}
                          className="p-1 text-slate-400 hover:text-white"
                          title="Cancel"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      /* Normal Account Row */
                      <div
                        onClick={() => handleSelect(acc.id)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-lg text-left cursor-pointer select-none`}
                      >
                        <div className="flex items-start space-x-2.5 min-w-0 flex-1 mr-2">
                          {/* Radio Selection Indicator */}
                          <div
                            className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 border ${
                              isSelected
                                ? 'bg-blue-600 border-blue-500 text-white'
                                : 'border-slate-700 bg-slate-950'
                            }`}
                          >
                            {isSelected && <Check className="w-2.5 h-2.5" />}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center space-x-1.5">
                              <span className={`font-semibold truncate ${isSelected ? 'text-white' : 'text-slate-200'}`}>
                                {acc.accountName}
                              </span>
                              {isSelected && (
                                <span className="text-[9px] font-bold uppercase bg-blue-500/20 text-blue-400 border border-blue-500/30 px-1.5 py-0.2 rounded shrink-0">
                                  Selected
                                </span>
                              )}
                              {acc.isDemoMode && (
                                <span className="text-[9px] font-bold uppercase bg-amber-500/15 text-amber-300 border border-amber-500/25 px-1 py-0.2 rounded shrink-0">
                                  Demo
                                </span>
                              )}
                            </div>

                            <div className="font-mono text-[10px] text-slate-400 truncate mt-0.5">
                              {acc.awsAccountId ? (
                                <span>ID: <span className="text-slate-300">{acc.awsAccountId}</span></span>
                              ) : (
                                <span className="text-slate-500">Sample Mock Environment</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Row Actions: Edit, Delete */}
                        <div className="flex items-center space-x-1 shrink-0 opacity-70 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => handleStartRename(e, acc)}
                            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                            title="Rename account nickname"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleStartDelete(e, acc.id)}
                            className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                            title="Delete / disconnect this account"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bottom Actions */}
            <div className="pt-2 mt-2 border-t border-slate-800/80 space-y-1">
              <Link
                href="/connect"
                onClick={() => setIsOpen(false)}
                className="flex items-center space-x-2 px-2.5 py-2 rounded-lg text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 font-medium transition-colors"
              >
                <Plus className="w-4 h-4 text-blue-400" />
                <span>Connect Another AWS Account</span>
              </Link>
              <Link
                href="/organizations"
                onClick={() => setIsOpen(false)}
                className="flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 text-[11px] transition-colors"
              >
                <FolderTree className="w-3.5 h-3.5 text-indigo-400" />
                <span>AWS Organization &amp; Member Accounts Tree</span>
              </Link>
              <Link
                href="/settings"
                onClick={() => setIsOpen(false)}
                className="flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 text-[11px] transition-colors"
              >
                <SettingsIcon className="w-3.5 h-3.5 text-slate-400" />
                <span>Manage Accounts in Settings</span>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
