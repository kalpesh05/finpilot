'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  Clock,
  History,
  AlertTriangle,
  Loader2,
  ExternalLink,
  Layers,
  Bell,
  Send,
  Plus,
  Edit2,
  Check,
  Building,
  Zap,
  Users,
  UserCheck,
  UserX,
  UserPlus,
  Palette,
  Eye,
  Sliders,
  Package,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { useToast } from '@/lib/toast-context';
import { usePersona } from '@/lib/persona-context';
import { PACK_DEFINITIONS, FeaturePackId, CommercialTier } from '@/lib/packaging/types';
import { IamOnboardingWizard } from '@/components/iam/IamOnboardingWizard';

interface AuditLogItem {
  id: string;
  action: string;
  status: string;
  apiEndpoint?: string;
  errorDetails?: string;
  initiatedBy: string;
  timestamp: string;
}

interface AccountItem {
  id: string;
  accountName: string;
  awsAccountId: string | null;
  roleArn: string;
  primaryRegion?: string;
  status: string;
  isDefault: boolean;
  isDemoMode: boolean;
  supportTier: string;
  lastSyncAt: string | null;
}

interface WebhookItem {
  id: string;
  name: string;
  webhookUrl: string;
  type: string;
  isActive: boolean;
  createdAt: string;
}

interface UserItem {
  id: string;
  name: string | null;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export default function SettingsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { activePacks, togglePack, commercialTier, setCommercialTier } = usePersona();
  const [activeTab, setActiveTab] = useState<'accounts' | 'slack' | 'team' | 'branding' | 'modules' | 'audit'>('accounts');

  // Multi-Account state
  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [accountToDelete, setAccountToDelete] = useState<AccountItem | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Slack Webhook state
  const [webhooks, setWebhooks] = useState<WebhookItem[]>([]);
  const [slackUrl, setSlackUrl] = useState('');
  const [slackChannelName, setSlackChannelName] = useState('FinOps Alerts');
  const [slackTesting, setSlackTesting] = useState(false);
  const [slackSaving, setSlackSaving] = useState(false);
  const [slackFeedback, setSlackFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Team & RBAC state
  const [users, setUsers] = useState<UserItem[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<string>('admin');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'finops_lead' | 'viewer'>('viewer');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Agency Branding & White-Label state
  const [companyName, setCompanyName] = useState('FinPilot');
  const [logoUrl, setLogoUrl] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#3b82f6');
  const [supportEmail, setSupportEmail] = useState('');
  const [reportDisclaimer, setReportDisclaimer] = useState('Confidential FinOps & DevOps Audit Report prepared for client infrastructure.');
  const [brandingSaving, setBrandingSaving] = useState(false);
  const [brandingFeedback, setBrandingFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Audit state
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Disconnect modal state
  const [disconnecting, setDisconnecting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [disconnected, setDisconnected] = useState(false);

  useEffect(() => {
    async function loadAllData() {
      try {
        const [accRes, hookRes, auditRes, userRes, brandRes] = await Promise.all([
          fetch('/api/accounts'),
          fetch('/api/webhooks'),
          fetch('/api/disconnect'),
          fetch('/api/users'),
          fetch('/api/branding'),
        ]);

        const accJson = await accRes.json();
        const hookJson = await hookRes.json();
        const auditJson = await auditRes.json();
        const userJson = await userRes.json();
        const brandJson = await brandRes.json();

        if (accJson.accounts) setAccounts(accJson.accounts);
        if (hookJson.webhooks) setWebhooks(hookJson.webhooks);
        if (auditJson.auditLogs) setAuditLogs(auditJson.auditLogs);
        if (userJson.users) setUsers(userJson.users);
        if (userJson.currentUser) setCurrentUserRole(userJson.currentUser.role);
        if (brandJson.branding) {
          setCompanyName(brandJson.branding.companyName || 'FinPilot');
          setLogoUrl(brandJson.branding.logoUrl || '');
          setPrimaryColor(brandJson.branding.primaryColor || '#3b82f6');
          setSupportEmail(brandJson.branding.supportEmail || '');
          setReportDisclaimer(brandJson.branding.reportDisclaimer || '');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadAllData();
  }, []);

  const handleTestSlack = async () => {
    if (!slackUrl) return;
    setSlackTesting(true);
    setSlackFeedback(null);
    try {
      const res = await fetch('/api/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhookUrl: slackUrl, action: 'test' }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setSlackFeedback({ type: 'error', message: data.error || 'Failed to send test message.' });
      } else {
        setSlackFeedback({ type: 'success', message: 'Test message delivered to Slack channel!' });
      }
    } catch (err: any) {
      setSlackFeedback({ type: 'error', message: err.message || 'Error communicating with Slack.' });
    } finally {
      setSlackTesting(false);
    }
  };

  const handleSaveSlack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slackUrl) return;
    setSlackSaving(true);
    setSlackFeedback(null);
    try {
      const res = await fetch('/api/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: slackChannelName, webhookUrl: slackUrl, action: 'save' }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        const err = data.error || 'Failed to save webhook.';
        setSlackFeedback({ type: 'error', message: err });
        toast.error(err, 'Webhook Failed');
      } else {
        const msg = 'Slack alert channel saved and activated!';
        setSlackFeedback({ type: 'success', message: msg });
        toast.success(msg, 'Slack Connected');
        setWebhooks((prev) => [data.webhook, ...prev]);
        setSlackUrl('');
      }
    } catch (err: any) {
      const errMsg = err.message || 'Error saving webhook.';
      setSlackFeedback({ type: 'error', message: errMsg });
      toast.error(errMsg, 'Webhook Error');
    } finally {
      setSlackSaving(false);
    }
  };

  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    setInviteLoading(true);
    setInviteFeedback(null);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'invite',
          email: inviteEmail,
          name: inviteName,
          role: inviteRole,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        const err = data.error || 'Failed to add user';
        setInviteFeedback({ type: 'error', message: err });
        toast.error(err, 'Invite Failed');
      } else {
        const msg = `Added ${inviteEmail} as ${inviteRole}!`;
        setInviteFeedback({ type: 'success', message: msg });
        toast.success(msg, 'Team Member Invited');
        setUsers((prev) => [...prev, data.user]);
        setInviteEmail('');
        setInviteName('');
      }
    } catch (err: any) {
      const errMsg = err.message || 'Error inviting user';
      setInviteFeedback({ type: 'error', message: errMsg });
      toast.error(errMsg, 'Invite Error');
    } finally {
      setInviteLoading(false);
    }
  };

  const handleUpdateRole = async (userId: string, newRole: string) => {
    try {
      await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_role', userId, role: newRole }),
      });
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
      toast.success(`Role updated to ${newRole}.`, 'Permissions Updated');
    } catch (err) {
      console.error(err);
      toast.error('Failed to update role.', 'Update Failed');
    }
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setBrandingSaving(true);
    setBrandingFeedback(null);
    try {
      const res = await fetch('/api/branding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          logoUrl,
          primaryColor,
          supportEmail,
          reportDisclaimer,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        const err = data.error || 'Failed to save branding';
        setBrandingFeedback({ type: 'error', message: err });
        toast.error(err, 'Branding Error');
      } else {
        const msg = 'Agency branding and white-label theme updated!';
        setBrandingFeedback({ type: 'success', message: msg });
        toast.success(msg, 'Branding Saved');
        router.refresh();
      }
    } catch (err: any) {
      const errMsg = err.message || 'Error saving branding';
      setBrandingFeedback({ type: 'error', message: errMsg });
      toast.error(errMsg, 'Save Failed');
    } finally {
      setBrandingSaving(false);
    }
  };

  const handleSetDefaultAccount = async (accountId: string) => {
    try {
      await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId, action: 'set_default' }),
      });
      setAccounts((prev) =>
        prev.map((a) => ({
          ...a,
          isDefault: a.id === accountId,
        }))
      );
      toast.success('Default active AWS account updated.', 'Account Switched');
      router.refresh();
    } catch (err) {
      console.error(err);
      toast.error('Failed to switch default account.', 'Switch Failed');
    }
  };

  const handleRenameAccount = async (accountId: string) => {
    if (!renameValue) return;
    try {
      await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId, action: 'rename', accountName: renameValue }),
      });
      setAccounts((prev) =>
        prev.map((a) => (a.id === accountId ? { ...a, accountName: renameValue } : a))
      );
      setEditingAccountId(null);
      toast.success('Account alias updated successfully.', 'Account Renamed');
    } catch (err) {
      console.error(err);
      toast.error('Failed to rename account.', 'Rename Failed');
    }
  };

  const handleUpdateRegion = async (accountId: string, newRegion: string) => {
    try {
      await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId, action: 'update_region', region: newRegion }),
      });
      setAccounts((prev) =>
        prev.map((a) => (a.id === accountId ? { ...a, primaryRegion: newRegion } : a))
      );
      toast.success(`Active region switched to ${newRegion}.`, 'Region Updated');
      router.refresh();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update primary region.', 'Update Failed');
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    setDeletingAccount(true);
    try {
      const res = await fetch('/api/accounts', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to delete account.', 'Delete Failed');
      } else {
        toast.success(data.message || 'Account removed successfully.', 'Account Deleted');
        setAccountToDelete(null);
        // Refresh accounts from API
        const accRes = await fetch('/api/accounts');
        const accJson = await accRes.json();
        if (accJson.accounts) {
          setAccounts(accJson.accounts);
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('finpilot-accounts-updated'));
        }
        router.refresh();
      }
    } catch (err: any) {
      toast.error(err.message || 'Error deleting account.', 'Delete Failed');
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleDisconnect = async () => {
    setDisconnecting(true);
    try {
      const res = await fetch('/api/disconnect', { method: 'POST' });
      if (res.ok) {
        toast.warning('AWS account connection removed.', 'Disconnected');
        setDisconnected(true);
        setShowConfirm(false);
        router.refresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDisconnecting(false);
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center text-slate-500 space-x-2 text-xs">
        <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
        <span>Loading settings & configurations...</span>
      </div>
    );
  }

  const defaultAccount = accounts.find((a) => a.isDefault) || accounts[0];

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Platform Governance"
        badgeIcon={<Sliders className="w-3.5 h-3.5" />}
        badgeVariant="blue"
        title="Platform Settings & Configurations"
        description="Manage multi-account AWS connections, configure Slack alerts, assign team roles, customize white-label branding, and inspect audit trails."
      />

      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* Left Category Navigation Panel */}
        <aside className="w-full md:w-56 shrink-0 bg-slate-900/80 border border-slate-800 rounded-2xl p-2 space-y-1">
          <button
            onClick={() => setActiveTab('accounts')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'accounts'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <div className="flex items-center space-x-2.5">
              <Building className="w-4 h-4" />
              <span>AWS Accounts</span>
            </div>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              activeTab === 'accounts' ? 'bg-blue-500/30 text-white' : 'bg-slate-800 text-slate-400'
            }`}>
              {accounts.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('slack')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'slack'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <div className="flex items-center space-x-2.5">
              <Bell className="w-4 h-4" />
              <span>Alert Notifications</span>
            </div>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              activeTab === 'slack' ? 'bg-blue-500/30 text-white' : 'bg-slate-800 text-slate-400'
            }`}>
              {webhooks.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('team')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'team'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <div className="flex items-center space-x-2.5">
              <Users className="w-4 h-4" />
              <span>Team & RBAC</span>
            </div>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              activeTab === 'team' ? 'bg-blue-500/30 text-white' : 'bg-slate-800 text-slate-400'
            }`}>
              {users.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('branding')}
            className={`w-full flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'branding'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>White-Label Branding</span>
          </button>

          <button
            onClick={() => setActiveTab('modules')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'modules'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <div className="flex items-center space-x-2.5">
              <Package className="w-4 h-4" />
              <span>Module Hub & Packaging</span>
            </div>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              activeTab === 'modules' ? 'bg-blue-500/30 text-white' : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
            }`}>
              {activePacks.length} Packs
            </span>
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`w-full flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'audit'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Audit Trail & Security</span>
          </button>
        </aside>

        {/* Right Content Area */}
        <div className="flex-1 min-w-0 w-full space-y-6">

      {/* Tab 1: Multi-Account Management */}
      {activeTab === 'accounts' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">Connected AWS Accounts</h2>
              <p className="text-xs text-slate-400">
                Switch between your Production, Staging, and Dev environments or connect additional AWS accounts.
              </p>
            </div>
            <Link
              href="/connect"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Connect Another Account</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center space-x-2">
                    {editingAccountId === acc.id ? (
                      <div className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-white"
                        />
                        <button
                          onClick={() => handleRenameAccount(acc.id)}
                          className="p-1 text-emerald-400 hover:text-emerald-300"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <h3 className="text-sm font-bold text-white">{acc.accountName}</h3>
                        <button
                          onClick={() => {
                            setEditingAccountId(acc.id);
                            setRenameValue(acc.accountName);
                          }}
                          className="text-slate-500 hover:text-slate-300"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                      </>
                    )}

                    {acc.isDefault && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        Active Account
                      </span>
                    )}
                    {acc.isDemoMode && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                        Demo Account
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-slate-400 font-mono flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>Account ID: <span className="text-slate-200">{acc.awsAccountId || 'Demo'}</span></span> &bull; 
                    <span>Role: <span className="text-slate-200 truncate">{acc.roleArn.split('/').pop()}</span></span> &bull; 
                    <span>Status: <span className="capitalize text-emerald-400">{acc.status}</span></span> &bull;
                    <span className="flex items-center space-x-1">
                      <span className="text-slate-400">Region:</span>
                      <select
                        value={acc.primaryRegion || 'ap-southeast-1'}
                        onChange={(e) => handleUpdateRegion(acc.id, e.target.value)}
                        className="bg-slate-950 text-blue-400 font-semibold border border-slate-700/80 rounded px-1.5 py-0.5 text-[11px] focus:ring-1 focus:ring-blue-500 cursor-pointer"
                      >
                        <option value="ap-southeast-1">ap-southeast-1 (Singapore)</option>
                        <option value="us-east-1">us-east-1 (N. Virginia)</option>
                        <option value="us-east-2">us-east-2 (Ohio)</option>
                        <option value="us-west-2">us-west-2 (Oregon)</option>
                        <option value="eu-west-1">eu-west-1 (Ireland)</option>
                        <option value="ap-south-1">ap-south-1 (Mumbai)</option>
                        <option value="ap-northeast-1">ap-northeast-1 (Tokyo)</option>
                      </select>
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  {!acc.isDefault && (
                    <button
                      onClick={() => handleSetDefaultAccount(acc.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
                    >
                      Switch to This Account
                    </button>
                  )}
                  <button
                    onClick={() => setAccountToDelete(acc)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/30 transition-colors"
                    title="Disconnect and remove from FinPilot (does not affect AWS)"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Delete Account Confirmation Modal */}
          {accountToDelete && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
              <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
                <div className="flex items-center space-x-3 text-rose-400">
                  <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
                    <Trash2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Disconnect &amp; Remove from FinPilot?</h3>
                    <p className="text-xs text-slate-400">Safe disconnection — your AWS cloud infrastructure is 100% untouched.</p>
                  </div>
                </div>

                <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-3.5 text-xs space-y-2">
                  <div className="flex justify-between items-center border-b border-slate-800/60 pb-2">
                    <span className="text-slate-400">Account:</span>
                    <span className="text-white font-semibold">{accountToDelete.accountName}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-slate-800/60 pb-2">
                    <span className="text-slate-400">AWS Account ID:</span>
                    <span className="text-slate-300 font-mono">{accountToDelete.awsAccountId || 'Demo Environment'}</span>
                  </div>
                  
                  {/* Safety Guarantee Highlight Box */}
                  <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 space-y-1">
                    <div className="font-semibold flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Zero-Risk Safety Guarantee</span>
                    </div>
                    <p className="text-[11px] text-emerald-400/90 leading-relaxed">
                      This <strong>only deletes the connection record inside FinPilot</strong>. None of your AWS resources (EC2, S3, RDS, IAM roles, or data) inside your Amazon Web Services console are ever deleted or modified.
                    </p>
                  </div>

                  {accountToDelete.isDefault && (
                    <p className="text-amber-400 text-[11px] pt-1 font-medium">
                      ⚠️ This is currently your active account. FinPilot will automatically switch to another connected account.
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAccountToDelete(null)}
                    disabled={deletingAccount}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAccount(accountToDelete.id)}
                    disabled={deletingAccount}
                    className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors"
                  >
                    {deletingAccount ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Removing...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove Connection</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Guided AWS IAM Onboarding & Pre-Flight Permission Sentinel */}
          <IamOnboardingWizard />
        </div>
      )}

      {/* Tab 2: Slack Alerting Integration */}
      {activeTab === 'slack' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-sm font-bold text-white">Slack Alerting Integration</h2>
            <p className="text-xs text-slate-400">
              Receive automatic notifications in your team's Slack channel whenever an AWS Budget breaches its threshold, a daily spend spike is detected, or new zero-downtime quick wins are discovered.
            </p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
            <form onSubmit={handleSaveSlack} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5 sm:col-span-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Channel / Alert Name
                  </label>
                  <input
                    type="text"
                    required
                    value={slackChannelName}
                    onChange={(e) => setSlackChannelName(e.target.value)}
                    placeholder="e.g. #finops-alerts"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-lg text-xs text-white"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300">
                    Slack Incoming Webhook URL
                  </label>
                  <input
                    type="url"
                    required
                    value={slackUrl}
                    onChange={(e) => setSlackUrl(e.target.value.trim())}
                    placeholder="https://hooks.slack.com/services/T000/B000/XXXX"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-lg text-xs font-mono text-white"
                  />
                </div>
              </div>

              {slackFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center space-x-2 ${
                    slackFeedback.type === 'success'
                      ? 'bg-emerald-950/30 border border-emerald-800/50 text-emerald-300'
                      : 'bg-rose-950/30 border border-rose-800/50 text-rose-300'
                  }`}
                >
                  {slackFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span>{slackFeedback.message}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-slate-500">
                  Powered by Slack Incoming Webhooks
                </span>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleTestSlack}
                    disabled={slackTesting || !slackUrl}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 border border-slate-700 transition-colors flex items-center space-x-1.5"
                  >
                    {slackTesting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5 text-blue-400" />
                    )}
                    <span>Send Test Notification</span>
                  </button>

                  <button
                    type="submit"
                    disabled={slackSaving || !slackUrl}
                    className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white shadow transition-colors"
                  >
                    {slackSaving ? 'Saving...' : 'Save & Activate'}
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Active Webhooks List */}
          {webhooks.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Active Webhooks ({webhooks.length})
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {webhooks.map((hook) => (
                  <div
                    key={hook.id}
                    className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5 flex items-center justify-between text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-semibold text-white flex items-center space-x-2">
                        <span>{hook.name}</span>
                        <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded">
                          Active
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {hook.webhookUrl.slice(0, 45)}...
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-500">
                      Added {new Date(hook.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Automated Background Cron Sentinel Section */}
          <div className="bg-gradient-to-r from-blue-950/30 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <h3 className="text-sm font-bold text-white">Automated Background FinOps Sentinel</h3>
                  <span className="text-[10px] uppercase font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                    Active
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Runs daily at 00:00 UTC to evaluate spend anomalies, check budgets, and post summary cards to Slack.
                </p>
              </div>

              <button
                type="button"
                onClick={async () => {
                  try {
                    toast.info('Running Daily FinOps evaluation across all connected accounts...', 'Cron Started');
                    const res = await fetch('/api/cron/sync-and-alert', { method: 'POST' });
                    const json = await res.json();
                    if (json.results && json.results.length > 0) {
                      const r = json.results[0];
                      toast.success(`Analyzed $${r.totalSpendAnalyzed}, detected ${r.anomaliesDetected} anomalies, ${r.quickWinsCount} quick wins, and dispatched ${r.slackDispatches} alerts.`, 'Daily FinOps Cron Complete');
                    } else {
                      toast.success('Daily FinOps Cron executed successfully.', 'Cron Finished');
                    }
                  } catch (err: any) {
                    toast.error('Cron execution error: ' + (err.message || 'Failed'), 'Cron Failed');
                  }
                }}
                className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow transition-all shrink-0"
              >
                <Zap className="w-3.5 h-3.5 text-emerald-200" />
                <span>Run Daily FinOps Cron Now</span>
              </button>
            </div>

            <div className="pt-3 border-t border-slate-800/80 space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-400">
                Automate with AWS EventBridge, GitHub Actions, or Linux Crontab:
              </span>
              <pre className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-[11px] font-mono text-cyan-300 overflow-x-auto">
                <code>curl -X POST http://localhost:3000/api/cron/sync-and-alert</code>
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Team & Role-Based Access Control (RBAC) */}
      {activeTab === 'team' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">Team Members & Access Roles (RBAC)</h2>
              <p className="text-xs text-slate-400">
                Grant specific permissions to DevOps engineers, FinOps leads, and financial viewers.
              </p>
            </div>
          </div>

          {/* Role Permissions Legend */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-xl space-y-1 text-xs">
              <div className="font-bold text-emerald-400 flex items-center space-x-1">
                <span>Admin / Owner</span>
              </div>
              <p className="text-slate-400 text-[11px]">
                Full privileges: Can connect/disconnect AWS accounts, execute 1-click quick fixes, invite users, and configure webhooks.
              </p>
            </div>

            <div className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-xl space-y-1 text-xs">
              <div className="font-bold text-blue-400 flex items-center space-x-1">
                <span>FinOps Lead</span>
              </div>
              <p className="text-slate-400 text-[11px]">
                Operational privileges: Can view all dashboards, model savings plans, download executive reports, and trigger syncs.
              </p>
            </div>

            <div className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-xl space-y-1 text-xs">
              <div className="font-bold text-purple-400 flex items-center space-x-1">
                <span>Viewer</span>
              </div>
              <p className="text-slate-400 text-[11px]">
                Read-only: Can inspect cost breakdown charts and service metrics. Cannot execute remediations or change settings.
              </p>
            </div>
          </div>

          {/* Invite Member Form */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Invite New Team Member
            </h3>

            <form onSubmit={handleInviteUser} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="e.g. Alex Chen"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Work Email
                  </label>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Role & Permission
                  </label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white font-medium"
                  >
                    <option value="admin">Admin (Full Control & Fixes)</option>
                    <option value="finops_lead">FinOps Lead (Audits & Reports)</option>
                    <option value="viewer">Viewer (Read-Only)</option>
                  </select>
                </div>
              </div>

              {inviteFeedback && (
                <div
                  className={`p-3 rounded-lg text-xs ${
                    inviteFeedback.type === 'success'
                      ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-800/50'
                      : 'bg-rose-950/40 text-rose-300 border border-rose-800/50'
                  }`}
                >
                  {inviteFeedback.message}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={inviteLoading}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow transition-colors flex items-center space-x-1.5"
                >
                  {inviteLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                  <span>Invite Member</span>
                </button>
              </div>
            </form>
          </div>

          {/* Members Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[480px]">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Member Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Access Role</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-medium text-white">
                        {u.name || 'Team Member'}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-300">
                        {u.email}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.role || 'viewer'}
                          onChange={(e) => handleUpdateRole(u.id, e.target.value)}
                          className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-slate-200 text-xs font-semibold focus:outline-none focus:border-blue-500"
                        >
                          <option value="admin">Admin</option>
                          <option value="finops_lead">FinOps Lead</option>
                          <option value="viewer">Viewer</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60 font-semibold">
                          Active
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Agency Branding & White-Label */}
      {activeTab === 'branding' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-sm font-bold text-white">Agency Branding & White-Label Customization</h2>
            <p className="text-xs text-slate-400">
              Customize the platform name, logo, primary accent colors, and executive audit disclaimers to deliver branded FinOps audits to clients.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Branding Form */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Brand Configuration
              </h3>

              <form onSubmit={handleSaveBranding} className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Agency / Brand Name
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Acme Cloud Advisory"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Logo Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://acmecloud.com/logo.png"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:border-blue-500 font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Primary Brand Color
                  </label>
                  <div className="flex items-center space-x-2">
                    {['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#06b6d4', '#f43f5e'].map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setPrimaryColor(color)}
                        style={{ backgroundColor: color }}
                        className={`w-6 h-6 rounded-full transition-transform ${
                          primaryColor === color ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-950 scale-110' : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                    <input
                      type="text"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="ml-2 w-24 px-2 py-1 bg-slate-950 border border-slate-800 rounded text-xs font-mono text-slate-300"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Support / Advisory Email
                  </label>
                  <input
                    type="email"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    placeholder="advisory@acmecloud.com"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Client Audit Report Disclaimer
                  </label>
                  <textarea
                    rows={2}
                    value={reportDisclaimer}
                    onChange={(e) => setReportDisclaimer(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 focus:border-blue-500"
                  />
                </div>

                {brandingFeedback && (
                  <div
                    className={`p-3 rounded-lg text-xs ${
                      brandingFeedback.type === 'success'
                        ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-800/50'
                        : 'bg-rose-950/40 text-rose-300 border border-rose-800/50'
                    }`}
                  >
                    {brandingFeedback.message}
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={brandingSaving}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow transition-colors flex items-center space-x-1.5"
                  >
                    {brandingSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    <span>Save White-Label Theme</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Live Client Report Preview */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
                <Eye className="w-3.5 h-3.5 text-blue-400" />
                <span>Live Client Report Header Preview</span>
              </h3>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center space-x-2.5">
                    {logoUrl ? (
                      <img src={logoUrl} alt="Logo" className="w-7 h-7 rounded object-contain" />
                    ) : (
                      <div
                        style={{ backgroundColor: primaryColor }}
                        className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-white text-xs shadow-md"
                      >
                        {companyName.slice(0, 1)}
                      </div>
                    )}
                    <div>
                      <h4 className="text-sm font-bold text-white leading-tight">{companyName}</h4>
                      <span className="text-[10px] text-slate-400">FinOps & DevOps Architecture Practice</span>
                    </div>
                  </div>

                  <span
                    style={{ borderColor: primaryColor, color: primaryColor }}
                    className="text-[10px] uppercase font-bold px-2 py-0.5 rounded border"
                  >
                    Executive Brief
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="text-slate-300 font-medium">
                    AWS Infrastructure & Cost Optimization Audit
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-400 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80">
                    <div>Client Account: <span className="text-white">Demo-AWS (123456789012)</span></div>
                    <div>Prepared By: <span className="text-white">{supportEmail || 'Advisory Team'}</span></div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-500 italic">
                  &ldquo;{reportDisclaimer}&rdquo;
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Module Hub & Commercial Packaging */}
      {activeTab === 'modules' && (
        <div className="space-y-6">
          {/* Packaging Tiers Overview */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Package className="w-4 h-4 text-blue-400" />
                  Commercial Packaging & Feature Packs
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tailor FinPilot to your organization&apos;s infrastructure. Toggle off feature packs to declutter navigation and match your billing tier.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Current Plan:</span>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-500/30 font-mono">
                  {commercialTier} Tier
                </span>
              </div>
            </div>

            {/* 3 Tier Selection Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              <div
                onClick={() => {
                  setCommercialTier('starter');
                  toast.success('Switched to Starter Tier simulation ($99/mo).', 'Plan Updated');
                }}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  commercialTier === 'starter'
                    ? 'bg-blue-950/30 border-blue-500 text-white shadow-lg shadow-blue-950/30'
                    : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200">Starter</span>
                  <span className="text-xs font-mono font-bold text-blue-400">$99/mo</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Essential FinOps, spend anomalies, and 1-click zombie cloud waste cleanup.
                </p>
                <span className="inline-block mt-2 text-[10px] text-slate-500">
                  Ideal for startups &lt;$15k/mo AWS spend
                </span>
              </div>

              <div
                onClick={() => {
                  setCommercialTier('growth');
                  toast.success('Switched to Growth SaaS Tier ($299/mo).', 'Plan Updated');
                }}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  commercialTier === 'growth'
                    ? 'bg-indigo-950/30 border-indigo-500 text-white shadow-lg shadow-indigo-950/30'
                    : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200">Growth SaaS</span>
                  <span className="text-xs font-mono font-bold text-indigo-400">$299/mo</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Kubernetes pod economics, RDS/DynamoDB tuner, S3 storage lens, and SP autopilot.
                </p>
                <span className="inline-block mt-2 text-[10px] text-indigo-400 font-medium">
                  Popular for scaling tech teams
                </span>
              </div>

              <div
                onClick={() => {
                  setCommercialTier('enterprise');
                  toast.success('Switched to Enterprise Tier ($799/mo).', 'Plan Updated');
                }}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  commercialTier === 'enterprise'
                    ? 'bg-amber-950/30 border-amber-500 text-white shadow-lg shadow-amber-950/30'
                    : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200">Enterprise & Agency</span>
                  <span className="text-xs font-mono font-bold text-amber-400">$799/mo</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Multi-account organization tree, OPA Rego policy engine, and split chargebacks.
                </p>
                <span className="inline-block mt-2 text-[10px] text-slate-500">
                  Full unconstrained governance suite
                </span>
              </div>
            </div>
          </div>

          {/* Feature Pack Switchboard */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white">Active Feature Packs Switchboard</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Toggle feature packs off to completely remove their corresponding routes from the navigation sidebar and search palette.
              </p>
            </div>

            <div className="space-y-3.5 divide-y divide-slate-800/60 pt-1">
              {(Object.keys(PACK_DEFINITIONS) as FeaturePackId[]).map((packId) => {
                const pack = PACK_DEFINITIONS[packId];
                const isEnabled = activePacks.includes(packId);
                const isCore = packId === 'core';

                return (
                  <div key={packId} className="pt-3.5 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-xs text-white">{pack.name}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-slate-800 text-slate-300 border border-slate-700">
                          {pack.tier}
                        </span>
                        {isCore && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                            Required Base
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {pack.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {pack.routes.map((r) => (
                          <span key={r} className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-400 border border-slate-700/50">
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {isCore ? (
                        <span className="text-xs text-slate-500 font-medium italic">
                          Always On
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            togglePack(packId);
                            toast.info(
                              `${pack.name} ${isEnabled ? 'disabled' : 'enabled'}. Navigation updated.`,
                              'Pack Toggled'
                            );
                          }}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            isEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                              isEnabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Compliance Audit & Disconnect */}
      {activeTab === 'audit' && (
        <div className="space-y-6">
          {/* Disconnect Alert if executed */}
          {disconnected && (
            <div className="bg-emerald-950/30 border border-emerald-800/50 rounded-xl p-5 space-y-2 text-xs">
              <div className="flex items-center space-x-2 text-emerald-400 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>Account Disconnected & All Background Polling Terminated</span>
              </div>
              <p className="text-slate-300">
                To delete the IAM role from AWS, open the CloudFormation console in your account and delete the stack.
              </p>
            </div>
          )}

          {/* Danger Zone */}
          {defaultAccount && defaultAccount.status === 'active' && !disconnected && (
            <div className="bg-rose-950/20 border border-rose-900/40 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-rose-400">Disconnect Active AWS Account</span>
                <p className="text-xs text-slate-400">
                  Immediately halts all polling jobs and clears active cached session tokens.
                </p>
              </div>

              {!showConfirm ? (
                <button
                  onClick={() => setShowConfirm(true)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600/15 text-rose-400 border border-rose-500/30 hover:bg-rose-600/25 transition-colors"
                >
                  Disconnect Account
                </button>
              ) : (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setShowConfirm(false)}
                    className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDisconnect}
                    disabled={disconnecting}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-500 shadow-md transition-colors flex items-center space-x-1"
                  >
                    {disconnecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    <span>Confirm Disconnect</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Audit Log Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <History className="w-4 h-4 text-blue-400" />
                <h2 className="text-sm font-bold text-white">Immutable Platform Audit Trail</h2>
              </div>
              <span className="text-xs text-slate-500 font-mono">
                Real-time API & AssumeRole ledger
              </span>
            </div>

            <div className="overflow-x-auto border border-slate-800 rounded-lg">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold font-sans">
                  <tr>
                    <th className="py-2.5 px-4">Timestamp</th>
                    <th className="py-2.5 px-4">Action</th>
                    <th className="py-2.5 px-4">Endpoint</th>
                    <th className="py-2.5 px-4">Initiated By</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-2.5 px-4 text-slate-400 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="py-2.5 px-4 text-slate-200">{log.action}</td>
                      <td className="py-2.5 px-4 text-slate-400">{log.apiEndpoint || '-'}</td>
                      <td className="py-2.5 px-4 text-slate-500">{log.initiatedBy}</td>
                      <td className="py-2.5 px-4 text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            log.status === 'success'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : log.status === 'degraded'
                              ? 'bg-amber-500/15 text-amber-400'
                              : 'bg-rose-500/15 text-rose-400'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
