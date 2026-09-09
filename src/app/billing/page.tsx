'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Zap,
  Sparkles,
  Layers,
  Users,
  Server,
  Download,
  Receipt,
  FileText,
  Clock,
  Check,
  Flame,
  Send,
} from 'lucide-react';
import { PlanTier } from '@/lib/billing/stripe-gateway';

export default function BillingPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [upgradingPlan, setUpgradingPlan] = useState<string | null>(null);
  const [upgradeMsg, setUpgradeMsg] = useState<string | null>(null);
  const [showWebhookModal, setShowWebhookModal] = useState(false);
  const [webhookEvent, setWebhookEvent] = useState('invoice.paid');
  const [webhookResult, setWebhookResult] = useState<any>(null);
  const [simulatingWebhook, setSimulatingWebhook] = useState(false);

  useEffect(() => {
    loadBillingData();
  }, []);

  async function loadBillingData() {
    try {
      const res = await fetch('/api/billing');
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (e) {
      console.error('Failed to load billing:', e);
    } finally {
      setLoading(false);
    }
  }

  const handleUpgrade = async (planId: string) => {
    setUpgradingPlan(planId);
    setUpgradeMsg(null);
    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId }),
      });
      const json = await res.json();
      if (json.success) {
        setUpgradeMsg(`Successfully switched to ${json.subscription.planId.toUpperCase()} plan! Quota limits adjusted.`);
        loadBillingData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUpgradingPlan(null);
    }
  };

  const handleSimulateWebhook = async () => {
    setSimulatingWebhook(true);
    setWebhookResult(null);
    try {
      let payload: any = {};
      if (webhookEvent === 'checkout.session.completed') {
        payload = {
          id: 'evt_test_checkout',
          type: 'checkout.session.completed',
          data: {
            object: {
              metadata: { tenantId: data?.subscription?.tenantId, planId: 'enterprise' },
            },
          },
        };
      } else if (webhookEvent === 'invoice.paid') {
        payload = {
          id: 'evt_test_invoice_paid',
          type: 'invoice.paid',
          data: {
            object: {
              amount_paid: 29900,
              customer: data?.subscription?.stripeCustomerId,
            },
          },
        };
      } else {
        payload = {
          id: 'evt_test_sub_updated',
          type: 'customer.subscription.updated',
          data: {
            object: {
              customer: data?.subscription?.stripeCustomerId,
              status: 'active',
            },
          },
        };
      }

      const res = await fetch('/api/billing/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-mock-signature': 'test-sig',
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      setWebhookResult(json);
      loadBillingData();
    } catch (e) {
      console.error(e);
    } finally {
      setSimulatingWebhook(false);
    }
  };

  const handleDownloadReceipt = (inv: any) => {
    const receiptContent = `=====================================================
                   FINPILOT INVOICE RECEIPT
=====================================================
Invoice Number : ${inv.invoiceNumber}
Billing Period : ${inv.period}
Issue Date     : ${inv.date}
Plan Tier      : ${inv.plan}
Payment Status : PAID (${inv.status?.toUpperCase() || 'PAID'})
Payment Method : Visa ending in 4242 (Stripe Test)
-----------------------------------------------------
Description                                    Amount
-----------------------------------------------------
FinPilot Cloud Cost Intelligence (${inv.plan})  $${inv.amountUsd?.toFixed(2) || '0.00'}
-----------------------------------------------------
TOTAL PAID     : $${inv.amountUsd?.toFixed(2) || '0.00'} USD
=====================================================
Thank you for building with FinPilot!
Support: billing@finpilot.io
=====================================================
`;
    const blob = new Blob([receiptContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${inv.invoiceNumber}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3 text-slate-400">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
        <p className="text-sm font-medium">Loading subscription quotas and invoice history...</p>
      </div>
    );
  }

  const { subscription, currentPlan, meters, invoices, availablePlans } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-indigo-950/25 to-slate-900 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <CreditCard className="w-3.5 h-3.5" />
                <span>Commercial SaaS Billing</span>
              </span>
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <ShieldCheck className="w-3 h-3" />
                <span>100% Read-Only Safety</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Subscription & Stripe Metering Gateway
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl">
              Manage enterprise FinOps tiers, track real-time resource quota consumption, and reconcile automated Stripe billing webhooks.
            </p>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <button
              onClick={() => setShowWebhookModal(true)}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all"
            >
              <Zap className="w-4 h-4 text-cyan-400" />
              <span>Stripe Webhook Simulator</span>
            </button>
          </div>
        </div>

        {upgradeMsg && (
          <div className="mt-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{upgradeMsg}</span>
          </div>
        )}
      </div>

      {/* Subscription Status Card */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="space-y-1">
          <span className="text-xs text-slate-400 block">Current Plan Tier</span>
          <div className="flex items-center space-x-2">
            <span className="text-xl font-extrabold text-white">{currentPlan.name}</span>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
              {subscription.status}
            </span>
          </div>
          <span className="text-xs text-slate-400 font-mono">${subscription.priceMonthlyUsd}/month</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs text-slate-400 block">Current Billing Period</span>
          <p className="text-sm font-semibold text-slate-200 font-mono">
            {new Date(subscription.currentPeriodStart).toLocaleDateString()} – {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
          </p>
          <span className="text-xs text-emerald-400 font-medium">Auto-renew active</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs text-slate-400 block">Stripe Customer ID</span>
          <p className="text-sm font-mono text-slate-300">
            {subscription.stripeCustomerId || 'cus_live_demo'}
          </p>
          <span className="text-[11px] text-slate-500">Stripe Billing v2 Connected</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs text-slate-400 block">Invoices Paid</span>
          <p className="text-xl font-bold text-white font-mono">
            {invoices.length} <span className="text-xs font-normal text-slate-400">receipts</span>
          </p>
          <span className="text-xs text-slate-400">100% On-time status</span>
        </div>
      </div>

      {/* Real-Time Usage Quotas */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">Real-Time Usage Quota Meters</h3>
            <p className="text-xs text-slate-400">Live platform consumption monitored against current plan thresholds.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Meter 1: Connected Accounts */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Server className="w-4 h-4 text-blue-400" />
                <span className="text-xs font-bold text-slate-200">Connected Accounts</span>
              </div>
              <span className="text-xs font-mono text-slate-300 font-bold">
                {meters.accounts.used} / {meters.accounts.limit}
              </span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
              <div
                className={`h-full rounded-full transition-all ${
                  meters.accounts.isWarning ? 'bg-amber-500' : 'bg-blue-500'
                }`}
                style={{ width: `${meters.accounts.percentage}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>{meters.accounts.percentage}% utilized</span>
              <span>{meters.accounts.limit - meters.accounts.used} slots remaining</span>
            </div>
          </div>

          {/* Meter 2: Spend Monitored */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Flame className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold text-slate-200">Spend Monitored</span>
              </div>
              <span className="text-xs font-mono text-slate-300 font-bold">
                ${meters.spend.usedUsd.toLocaleString()} / ${meters.spend.limitUsd.toLocaleString()}
              </span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
              <div
                className={`h-full rounded-full transition-all ${
                  meters.spend.isWarning ? 'bg-amber-500' : 'bg-cyan-500'
                }`}
                style={{ width: `${meters.spend.percentage}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>{meters.spend.percentage}% of tier ceiling</span>
              <span>Monthly cloud run-rate</span>
            </div>
          </div>

          {/* Meter 3: Team Seats */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-bold text-slate-200">Engineering Seats</span>
              </div>
              <span className="text-xs font-mono text-slate-300 font-bold">
                {meters.seats.used} / {meters.seats.limit}
              </span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
              <div
                className={`h-full rounded-full transition-all ${
                  meters.seats.isWarning ? 'bg-amber-500' : 'bg-indigo-500'
                }`}
                style={{ width: `${meters.seats.percentage}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>{meters.seats.percentage}% assigned</span>
              <span>{meters.seats.limit - meters.seats.used} seats open</span>
            </div>
          </div>
        </div>
      </div>

      {/* Plan Tiers Upgrade Matrix */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-bold text-white">Commercial Subscription Plans</h3>
          <p className="text-xs text-slate-400">Scale quota limits or downgrade flexibly with instant prorated adjustments.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {availablePlans.map((plan: PlanTier) => {
            const isCurrent = subscription.planId === plan.id;
            return (
              <div
                key={plan.id}
                className={`rounded-2xl p-6 space-y-5 border flex flex-col justify-between transition-all ${
                  isCurrent
                    ? 'bg-slate-900/90 border-blue-500/50 ring-1 ring-blue-500/30 shadow-xl'
                    : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-base font-bold text-white">{plan.name}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{plan.description}</p>
                    </div>
                    {plan.badge && (
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/30">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline space-x-1">
                    <span className="text-3xl font-extrabold text-white">${plan.priceMonthlyUsd}</span>
                    <span className="text-xs text-slate-400 font-normal">/month</span>
                  </div>

                  <div className="border-t border-slate-800 pt-4 space-y-2.5 text-xs text-slate-300">
                    {plan.features.map((feat, i) => (
                      <div key={i} className="flex items-start space-x-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800">
                  {isCurrent ? (
                    <button
                      disabled
                      className="w-full py-2.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700 cursor-default"
                    >
                      Active Plan
                    </button>
                  ) : (
                    <button
                      onClick={() => handleUpgrade(plan.id)}
                      disabled={upgradingPlan === plan.id}
                      className="w-full py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/20 transition-all flex items-center justify-center space-x-1.5"
                    >
                      <span>{upgradingPlan === plan.id ? 'Switching...' : `Switch to ${plan.name}`}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Invoices History Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-2">
            <Receipt className="w-5 h-5 text-blue-400" />
            <h3 className="text-lg font-bold text-white">Billing Receipts & Invoice History</h3>
          </div>
          <span className="text-xs font-mono text-slate-400 bg-slate-950 px-3 py-1 rounded border border-slate-800">
            {invoices.length} Invoices
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/60">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Invoice Number</th>
                <th className="px-4 py-3">Plan / Description</th>
                <th className="px-4 py-3">Billing Period</th>
                <th className="px-4 py-3">Amount Paid</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {invoices.map((inv: any) => (
                <tr key={inv.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono font-bold text-white">
                    {inv.invoiceNumber}
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    {inv.planName}
                  </td>
                  <td className="px-4 py-3 text-slate-400 font-mono">
                    {inv.billingPeriod}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-white">
                    ${inv.amountUsd.toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase">
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDownloadReceipt(inv)}
                      className="inline-flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all"
                    >
                      <Download className="w-3 h-3 text-slate-400" />
                      <span>PDF</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Webhook Simulator Modal */}
      {showWebhookModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <Zap className="w-5 h-5 text-cyan-400" />
                <h4 className="text-base font-bold text-white">Stripe Webhook Simulator</h4>
              </div>
              <button
                onClick={() => setShowWebhookModal(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                ✕ Close
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Test automated inbound Stripe webhook events to verify signature verification and subscription reconciliation.
            </p>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Simulate Stripe Event</label>
              <select
                value={webhookEvent}
                onChange={(e) => setWebhookEvent(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="invoice.paid">invoice.paid ($299/mo renewal)</option>
                <option value="checkout.session.completed">checkout.session.completed (Upgrade to Enterprise)</option>
                <option value="customer.subscription.updated">customer.subscription.updated (Status Active)</option>
              </select>
            </div>

            {webhookResult && (
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono space-y-1">
                <span className="text-emerald-400 font-bold">HTTP 200 OK — Webhook Reconciled:</span>
                <pre className="text-[11px] text-slate-300 overflow-x-auto">
                  {JSON.stringify(webhookResult, null, 2)}
                </pre>
              </div>
            )}

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                onClick={() => setShowWebhookModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
              >
                Done
              </button>
              <button
                onClick={handleSimulateWebhook}
                disabled={simulatingWebhook}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-all flex items-center space-x-1.5"
              >
                <Send className={`w-3.5 h-3.5 ${simulatingWebhook ? 'animate-spin' : ''}`} />
                <span>{simulatingWebhook ? 'Sending...' : 'Dispatch Mock Webhook'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
