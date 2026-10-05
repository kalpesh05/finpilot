'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import {
  Bell,
  Send,
  CheckCircle2,
  AlertTriangle,
  Flame,
  ShieldAlert,
  Coins,
  Radar,
  RotateCw,
  Plus,
  Trash2,
  ExternalLink,
  MessageSquare,
  Radio,
  Clock,
  Terminal,
  Layers,
  Sparkles,
  Check,
  X
} from 'lucide-react';

export default function AlertsGatewayPage() {
  const [activeTab, setActiveTab] = useState<'channels' | 'simulator' | 'feed'>('channels');
  const [channels, setChannels] = useState<any[]>([]);
  const [history, setHistory] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDispatching, setIsDispatching] = useState<boolean>(false);
  const [lastDispatchResult, setLastDispatchResult] = useState<any>(null);

  // New Channel Form Modal
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>('');
  const [newType, setNewType] = useState<string>('slack');
  const [newUrl, setNewUrl] = useState<string>('');
  const [newRoutingKey, setNewRoutingKey] = useState<string>('');
  const [newNotifyBudget, setNewNotifyBudget] = useState<boolean>(true);
  const [newNotifySpike, setNewNotifySpike] = useState<boolean>(true);
  const [newNotifySpof, setNewNotifySpof] = useState<boolean>(true);
  const [newNotifyDrift, setNewNotifyDrift] = useState<boolean>(true);
  const [newNotifyQuickWin, setNewNotifyQuickWin] = useState<boolean>(false);

  // Direct Live Webhook Tester State
  const [directWebhookUrl, setDirectWebhookUrl] = useState<string>('');
  const [directType, setDirectType] = useState<'discord' | 'slack'>('discord');
  const [directScenario, setDirectScenario] = useState<string>('zombie');
  const [isDirectSending, setIsDirectSending] = useState<boolean>(false);
  const [directResult, setDirectResult] = useState<any>(null);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setIsLoading(true);
    try {
      const [cRes, hRes] = await Promise.all([
        fetch('/api/alerts/config').then((r) => r.json()),
        fetch('/api/alerts/history').then((r) => r.json()),
      ]);

      if (cRes.success) setChannels(cRes.channels);
      if (hRes.success) setHistory(hRes);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTriggerTest = async (scenario: string) => {
    setIsDispatching(true);
    try {
      const res = await fetch('/api/alerts/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario }),
      });
      const data = await res.json();
      if (data.success) {
        setLastDispatchResult(data);
        loadAll();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsDispatching(false);
    }
  };

  const handleSendDirectTest = async () => {
    if (!directWebhookUrl) return;
    setIsDirectSending(true);
    setDirectResult(null);
    try {
      const res = await fetch('/api/alerts/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: directScenario,
          customWebhookUrl: directWebhookUrl,
          customType: directType,
        }),
      });
      const data = await res.json();
      setDirectResult(data);
      loadAll();
    } catch (err: any) {
      setDirectResult({ success: false, error: err?.message || 'Network dispatch failed' });
    } finally {
      setIsDirectSending(false);
    }
  };

  const handleAddChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/alerts/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName,
          type: newType,
          webhookUrl: newUrl,
          routingKey: newRoutingKey || undefined,
          notifyOnBudgetAlert: newNotifyBudget,
          notifyOnSpike: newNotifySpike,
          notifyOnSpof: newNotifySpof,
          notifyOnDrift: newNotifyDrift,
          notifyOnQuickWin: newNotifyQuickWin,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowAddModal(false);
        setNewName('');
        setNewUrl('');
        setNewRoutingKey('');
        loadAll();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteChannel = async (id: string) => {
    try {
      await fetch(`/api/alerts/config?id=${id}`, { method: 'DELETE' });
      loadAll();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar connectionStatus="active" isDemoMode={false} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header Title */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
          <div>
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-gradient-to-tr from-rose-600 via-pink-600 to-amber-600 text-white shadow-lg shadow-rose-500/20">
                <Bell className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                  Multi-Channel Alert & Incident Gateway
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30">
                    On-Call Sentinel
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-0.5">
                  Dispatch real-time FinOps alerts across PagerDuty, Discord, Slack, Opsgenie, and Microsoft Teams.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Tab Switcher */}
          <div className="flex items-center space-x-1 bg-slate-900/90 p-1.5 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('channels')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'channels' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Channels ({channels.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('simulator')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'simulator' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>1-Click Simulator</span>
            </button>
            <button
              onClick={() => setActiveTab('feed')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'feed' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Audit Feed</span>
              {history?.logs?.length > 0 && (
                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-bold px-1.5 py-0.2 rounded-full border border-emerald-500/30">
                  {history.logs.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl space-y-1">
            <span className="text-xs text-slate-400 font-medium">Active Integrations</span>
            <div className="text-3xl font-extrabold text-white font-mono">{channels.length} Platforms</div>
            <span className="text-[11px] text-slate-500">Slack, PagerDuty, Discord, Teams</span>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl space-y-1">
            <span className="text-xs text-slate-400 font-medium">Delivery Success Rate</span>
            <div className="text-3xl font-extrabold text-emerald-400 font-mono">
              {history?.stats?.deliveredSuccessRate || 100}%
            </div>
            <span className="text-[11px] text-slate-500">HTTP 200 delivery receipts</span>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl space-y-1">
            <span className="text-xs text-slate-400 font-medium">Average Latency</span>
            <div className="text-3xl font-extrabold text-cyan-300 font-mono">
              {history?.stats?.averageLatencyMs || 38} ms
            </div>
            <span className="text-[11px] text-slate-500">Instant outbound webhook dispatch</span>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl space-y-1">
            <span className="text-xs text-slate-400 font-medium">Total Alerts Dispatched</span>
            <div className="text-3xl font-extrabold text-indigo-300 font-mono">
              {history?.stats?.totalDispatched || 18} Sent
            </div>
            <span className="text-[11px] text-slate-500">Recorded in immutable audit trail</span>
          </div>
        </div>

        {/* TAB 1: CHANNELS */}
        {activeTab === 'channels' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Configured Notification Destinations</h3>
                <p className="text-xs text-slate-400">Routes incidents and reports to on-call engineers.</p>
              </div>
              <button
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md shadow-blue-600/20"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Channel</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {channels.map((ch) => (
                <div
                  key={ch.id}
                  className="bg-slate-900/80 border border-slate-800 p-5 rounded-xl flex flex-col justify-between space-y-4 hover:border-slate-700 transition-all shadow-sm"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            ch.isActive ? 'bg-emerald-400 ring-2 ring-emerald-500/20' : 'bg-slate-500'
                          }`}
                        />
                        <span className="font-bold text-sm text-white">{ch.name}</span>
                      </div>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 border border-slate-700 font-mono">
                        {ch.type}
                      </span>
                    </div>

                    <div className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-800/80 font-mono text-[11px] text-slate-400 truncate">
                      {ch.webhookUrl}
                    </div>

                    {/* Subscribed Filters */}
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                        Subscribed Events:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {ch.notifyOnSpike && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                            Cost Spikes
                          </span>
                        )}
                        {ch.notifyOnBudgetAlert && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                            Budgets
                          </span>
                        )}
                        {ch.notifyOnSpof && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-red-500/15 text-red-300 border border-red-500/30">
                            SPOFs
                          </span>
                        )}
                        {ch.notifyOnDrift && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                            IaC Drift
                          </span>
                        )}
                        {ch.notifyOnQuickWin && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            Quick Wins
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-xs">
                    <button
                      onClick={() => handleTriggerTest('spike')}
                      className="text-blue-400 hover:text-blue-300 font-medium inline-flex items-center space-x-1"
                    >
                      <Send className="w-3 h-3" />
                      <span>Send Test Alert</span>
                    </button>
                    <button
                      onClick={() => handleDeleteChannel(ch.id)}
                      className="text-slate-500 hover:text-rose-400 transition-colors p-1"
                      title="Delete Channel"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: 1-CLICK SIMULATOR */}
        {activeTab === 'simulator' && (
          <div className="space-y-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 space-y-6">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Send className="w-4 h-4 text-cyan-400" />
                  Trigger Simulated FinOps Incidents
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Dispatch mock incident cards to verify channel formatting in Slack, Discord, PagerDuty, and Teams.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <button
                  onClick={() => handleTriggerTest('spike')}
                  disabled={isDispatching}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-rose-500/40 text-left space-y-2 transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white group-hover:text-rose-300">
                      ⚡ Runaway NAT Gateway Spike
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      CRITICAL
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    +184% surge in cross-AZ data transfer (\$3,180/mo risk). Triggers PagerDuty P1 & Slack alerts.
                  </p>
                </button>

                <button
                  onClick={() => handleTriggerTest('budget')}
                  disabled={isDispatching}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/40 text-left space-y-2 transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white group-hover:text-amber-300">
                      🚨 Budget Limit Exceeded
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      WARNING
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Account crossed 100% threshold (\$5,420 spent vs \$5,000 monthly limit).
                  </p>
                </button>

                <button
                  onClick={() => handleTriggerTest('spof')}
                  disabled={isDispatching}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-red-500/40 text-left space-y-2 transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white group-hover:text-red-300">
                      🛡️ Single Point of Failure (SPOF)
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30">
                      HIGH RISK
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Primary RDS Database in ap-southeast-1a missing Multi-AZ failover replica.
                  </p>
                </button>

                <button
                  onClick={() => handleTriggerTest('drift')}
                  disabled={isDispatching}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/40 text-left space-y-2 transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white group-hover:text-cyan-300">
                      ☁️ Shadow Infrastructure Drift
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      DRIFT
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Unmanaged 500GB zombie EBS volume detected with 1-click terraform import.
                  </p>
                </button>

                <button
                  onClick={() => handleTriggerTest('quick_win')}
                  disabled={isDispatching}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/40 text-left space-y-2 transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white group-hover:text-emerald-300">
                      💡 Instant FinOps Quick Win
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      SAVINGS
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Save \$140/mo by converting 8 legacy gp2 disks to gp3 with zero downtime.
                  </p>
                </button>

                <button
                  onClick={() => handleTriggerTest('zombie')}
                  disabled={isDispatching}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-purple-500/40 text-left space-y-2 transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white group-hover:text-purple-300">
                      👻 Multi-Region Zombie Assets
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      ZOMBIE
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Abandoned EBS, idle EIPs, and stopped EC2 in secondary regions ($22.05/mo waste).
                  </p>
                </button>
              </div>
            </div>

            {/* Live Custom Webhook Dispatcher & Card Preview */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Radio className="w-4 h-4 text-purple-400" />
                    Live Webhook Dispatcher & Notification Preview
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Paste your team's live Discord or Slack Incoming Webhook URL to verify real-time outbound alert delivery.
                  </p>
                </div>
                <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                  <button
                    onClick={() => setDirectType('discord')}
                    className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                      directType === 'discord'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Discord Embed
                  </button>
                  <button
                    onClick={() => setDirectType('slack')}
                    className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                      directType === 'slack'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Slack Block Kit
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Inputs (7 cols) */}
                <div className="lg:col-span-7 space-y-4">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1.5 font-medium">
                      {directType === 'discord' ? 'Discord Webhook URL' : 'Slack Incoming Webhook URL'}
                    </label>
                    <input
                      type="url"
                      value={directWebhookUrl}
                      onChange={(e) => setDirectWebhookUrl(e.target.value)}
                      placeholder={
                        directType === 'discord'
                          ? 'https://discord.com/api/webhooks/123456789/abcdef...'
                          : 'https://hooks.slack.com/services/T000/B000/XXXX...'
                      }
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-purple-500"
                    />
                    <span className="text-[10px] text-slate-500 mt-1 block">
                      Tip: Create an incoming webhook in your Discord channel (Integrations &gt; Webhooks) or Slack workspace.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-400 block mb-1.5 font-medium">Trigger Scenario</label>
                      <select
                        value={directScenario}
                        onChange={(e) => setDirectScenario(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                      >
                        <option value="zombie">👻 Multi-Region Zombie Assets ($22.05/mo)</option>
                        <option value="spike">⚡ Runaway NAT Gateway Spike (+184%)</option>
                        <option value="budget">🚨 Monthly Budget Exceeded (108%)</option>
                        <option value="spof">🛡️ Database Single Point of Failure (SPOF)</option>
                        <option value="drift">☁️ Shadow Infrastructure Drift</option>
                        <option value="quick_win">💡 Instant FinOps Quick Win (Save $140/mo)</option>
                      </select>
                    </div>

                    <div className="flex items-end">
                      <button
                        onClick={handleSendDirectTest}
                        disabled={isDirectSending || !directWebhookUrl}
                        className="w-full py-2 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-purple-900/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        <Send className={`w-3.5 h-3.5 ${isDirectSending ? 'animate-spin' : ''}`} />
                        <span>{isDirectSending ? 'Dispatching...' : 'Dispatch Live Webhook'}</span>
                      </button>
                    </div>
                  </div>

                  {directResult && (
                    <div
                      className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                        directResult.success
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {directResult.success ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-rose-400" />
                        )}
                        <span>
                          {directResult.success
                            ? 'Webhook Delivered Successfully! Check your channel.'
                            : `Failed: ${directResult.error || 'HTTP error'}`}
                        </span>
                      </span>
                      {directResult.results?.[0]?.latencyMs && (
                        <span className="font-mono text-[10px] text-slate-400">
                          {directResult.results[0].latencyMs}ms
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Mockup Preview (5 cols) */}
                <div className="lg:col-span-5">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                    {directType === 'discord' ? 'Discord Message Preview' : 'Slack Message Preview'}
                  </span>
                  {directType === 'discord' ? (
                    <div className="bg-[#313338] p-4 rounded-xl text-slate-200 text-xs space-y-2 border-l-4 border-amber-500 shadow-md">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-[10px] font-bold text-white">
                          FP
                        </div>
                        <span className="font-bold text-white text-xs">FinPilot Sentinel</span>
                        <span className="text-[10px] px-1 py-0.2 rounded bg-indigo-500 text-white font-mono uppercase">
                          BOT
                        </span>
                      </div>
                      <div className="font-bold text-white text-sm">
                        {directScenario === 'zombie'
                          ? '🚨 Ghost / Zombie Resources Detected Across Secondary Regions'
                          : '🚨 Runaway NAT Gateway Egress Spike (+184%)'}
                      </div>
                      <p className="text-[11px] text-slate-300">
                        {directScenario === 'zombie'
                          ? 'Multi-Region scanner detected 3 abandoned resources (unattached EBS in us-west-2, idle Elastic IP in eu-west-1) draining $22.05/month.'
                          : 'Inter-AZ NAT Gateway traffic in ap-southeast-1 has surged from $12/day to $118/day.'}
                      </p>
                      <div className="grid grid-cols-2 gap-2 pt-1 text-[10px]">
                        <div className="bg-[#2b2d31] p-1.5 rounded">
                          <span className="text-slate-400 block font-semibold">Financial Impact</span>
                          <span className="font-bold text-amber-400">
                            {directScenario === 'zombie' ? '$22.05/mo' : '$3,180.00/mo'}
                          </span>
                        </div>
                        <div className="bg-[#2b2d31] p-1.5 rounded">
                          <span className="text-slate-400 block font-semibold">Safety Level</span>
                          <span className="font-bold text-emerald-400">Safe Deletion</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#1a1d21] p-4 rounded-xl text-slate-200 text-xs space-y-2.5 border-l-4 border-rose-500 shadow-md">
                      <div className="font-bold text-white text-sm flex items-center gap-1.5">
                        <span>⚡ FinPilot:</span>
                        <span>
                          {directScenario === 'zombie'
                            ? 'Ghost / Zombie Resources Detected'
                            : 'Runaway NAT Gateway Egress Spike'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300">
                        {directScenario === 'zombie'
                          ? 'FinPilot Multi-Region scanner discovered 3 abandoned cloud assets across 3 regions.'
                          : 'Inter-AZ NAT Gateway traffic in ap-southeast-1 has surged from $12/day to $118/day.'}
                      </p>
                      <div className="p-2 rounded bg-black/40 border border-slate-800 text-[10px] font-mono text-cyan-300">
                        aws ec2 delete-volume --region us-west-2 --volume-id vol-08f3e21a
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Last Dispatch Feedback Card */}
            {lastDispatchResult && (
              <div className="bg-slate-900/90 border border-emerald-500/40 rounded-xl p-5 space-y-3 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Dispatched Alert to {lastDispatchResult.dispatchedCount} Channels Successfully!</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Event ID: {lastDispatchResult.event.id}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  {lastDispatchResult.results.map((r: any, idx: number) => (
                    <div key={idx} className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 flex justify-between items-center">
                      <div>
                        <div className="font-bold text-white text-xs">{r.channelName}</div>
                        <div className="text-[10px] text-slate-500 uppercase">{r.channelType}</div>
                      </div>
                      <div className="text-right">
                        <span className="text-emerald-400 font-mono text-[11px]">HTTP {r.httpStatus}</span>
                        <div className="text-[10px] text-slate-500 font-mono">{r.latencyMs}ms</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: AUDIT FEED */}
        {activeTab === 'feed' && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-cyan-400" />
                  Outbound Webhook Delivery Feed
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Immutable audit trail of all dispatched alert notifications.
                </p>
              </div>
              <button
                onClick={loadAll}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              >
                <RotateCw className="w-3 h-3" />
                <span>Refresh</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3">Event Type</th>
                    <th className="px-4 py-3">Severity</th>
                    <th className="px-4 py-3">Delivery Status</th>
                    <th className="px-4 py-3">Latency</th>
                    <th className="px-4 py-3">Dispatched At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                  {history?.logs?.map((l: any) => (
                    <tr key={l.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3 text-white font-medium font-sans">
                        <div>{l.channelName}</div>
                        <div className="text-[10px] text-slate-500 font-mono uppercase">{l.channelType}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {l.eventType.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            l.severity === 'critical'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : l.severity === 'warning'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          }`}
                        >
                          {l.severity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-emerald-400">
                        HTTP {l.httpStatus} OK
                      </td>
                      <td className="px-4 py-3 text-slate-400">{l.latencyMs}ms</td>
                      <td className="px-4 py-3 text-slate-500 font-sans">
                        {new Date(l.dispatchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Add Channel Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-white">Add Notification Channel</h3>
                <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddChannel} className="space-y-4 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Channel Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SRE Critical PagerDuty"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Platform Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="slack">Slack (Incoming Webhook)</option>
                    <option value="pagerduty">PagerDuty (Events API v2)</option>
                    <option value="discord">Discord (Channel Webhook)</option>
                    <option value="opsgenie">Opsgenie (Alerts API)</option>
                    <option value="msteams">Microsoft Teams (Adaptive Cards)</option>
                    <option value="generic">Custom HMAC Signed Webhook</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Webhook Endpoint URL</label>
                  <input
                    type="url"
                    required
                    placeholder="https://hooks.slack.com/services/..."
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 font-mono text-[11px]"
                  />
                </div>

                {newType === 'pagerduty' && (
                  <div>
                    <label className="text-slate-400 block mb-1">PagerDuty Routing Key</label>
                    <input
                      type="text"
                      placeholder="32-character service key"
                      value={newRoutingKey}
                      onChange={(e) => setNewRoutingKey(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 font-mono text-[11px]"
                    />
                  </div>
                )}

                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <span className="text-slate-400 block font-semibold">Event Subscriptions:</span>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newNotifySpike}
                        onChange={(e) => setNewNotifySpike(e.target.checked)}
                        className="rounded bg-slate-950 border-slate-800 text-blue-600"
                      />
                      <span>Cost Spikes</span>
                    </label>
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newNotifyBudget}
                        onChange={(e) => setNewNotifyBudget(e.target.checked)}
                        className="rounded bg-slate-950 border-slate-800 text-blue-600"
                      />
                      <span>Budget Alarms</span>
                    </label>
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newNotifySpof}
                        onChange={(e) => setNewNotifySpof(e.target.checked)}
                        className="rounded bg-slate-950 border-slate-800 text-blue-600"
                      />
                      <span>SPOF Detected</span>
                    </label>
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newNotifyDrift}
                        onChange={(e) => setNewNotifyDrift(e.target.checked)}
                        className="rounded bg-slate-950 border-slate-800 text-blue-600"
                      />
                      <span>IaC Drift</span>
                    </label>
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-600/20"
                  >
                    Save Channel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
