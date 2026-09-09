'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Bot,
  Send,
  Sparkles,
  Terminal,
  Copy,
  Check,
  ArrowRight,
  Loader2,
  RefreshCw,
  AlertTriangle,
  Coins,
  Cpu,
  Layers,
  ExternalLink,
  ShieldCheck,
  Zap
} from 'lucide-react';
import MarkdownViewer from '@/components/MarkdownViewer';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  codeSnippet?: {
    language: string;
    title: string;
    code: string;
  };
  suggestions?: string[];
  referencedLinks?: Array<{ label: string; href: string }>;
  timestamp: string;
  provider?: 'external-llm' | 'finpilot-expert';
  verifiedFacts?: Array<{
    label: string;
    value: string;
    sourceApi: string;
  }>;
  loggedToolCalls?: string[];
}

const STARTER_PROMPTS = [
  { label: 'Why did NAT Gateway spike?', icon: AlertTriangle },
  { label: 'Show 1-click zero-downtime quick wins', icon: Zap },
  { label: 'How much can we save with Savings Plans?', icon: Coins },
  { label: 'Generate Terraform to upgrade gp2 to gp3', icon: Terminal },
  { label: 'Audit Kubernetes cluster waste', icon: Cpu },
];

export default function CopilotPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `👋 **Welcome to your AI FinOps Copilot!**\n\nI have real-time read access to your connected AWS cost snapshots, detected anomalies, Kubernetes pod economics, and 1-click optimization playbooks.\n\nAsk me anything in plain English, or select a starter prompt below:`,
      suggestions: [
        'Why did NAT Gateway spike?',
        'Show 1-click zero-downtime quick wins',
        'How much can we save with Savings Plans?',
        'Generate Terraform to upgrade gp2 to gp3',
      ],
      referencedLinks: [
        { label: 'Executive Dashboard', href: '/' },
        { label: 'Cost Anomaly Hunter', href: '/anomalies' },
        { label: 'Cloud Architecture Topology', href: '/architecture' },
      ],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputPrompt, setInputPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (messageText?: string) => {
    const textToSend = messageText || inputPrompt;
    if (!textToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt('');
    setLoading(true);

    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          route: '/copilot',
          history: messages.slice(-4).map((m) => ({ sender: m.sender, text: m.text })),
        }),
      });
      const data = await res.json();

      if (data.reply) {
        const assistantMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          sender: 'assistant',
          text: data.reply,
          codeSnippet: data.codeSnippet,
          suggestions: data.suggestions,
          referencedLinks: data.referencedLinks,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          provider: data.provider,
          verifiedFacts: data.verifiedFacts,
          loggedToolCalls: data.loggedToolCalls,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } else {
        throw new Error(data.error || 'Failed to get response');
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: `⚠️ **Error communicating with Copilot:** ${err.message}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: 'welcome',
        sender: 'assistant',
        text: `👋 **Welcome to your AI FinOps Copilot!**\n\nI have real-time read access to your connected AWS cost snapshots, detected anomalies, Kubernetes pod economics, and 1-click optimization playbooks.\n\nAsk me anything in plain English, or select a starter prompt below:`,
        suggestions: [
          'Why did NAT Gateway spike?',
          'Show 1-click zero-downtime quick wins',
          'How much can we save with Savings Plans?',
          'Generate Terraform to upgrade gp2 to gp3',
        ],
        referencedLinks: [
          { label: 'Executive Dashboard', href: '/' },
          { label: 'Cost Anomaly Hunter', href: '/anomalies' },
          { label: 'Cloud Architecture Topology', href: '/architecture' },
        ],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setInputPrompt('');
  };

  const handleCopy = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-140px)] flex flex-col space-y-4">
      {/* Header */}
      <div className="shrink-0 bg-gradient-to-r from-blue-950/40 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Bot className="w-3.5 h-3.5" />
            <span>AI FinOps & DevOps Copilot</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Conversational Cloud Intelligence
          </h1>
          <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
            Query live spend metrics, trace sudden billing anomalies, generate Terraform scripts, and model Savings Plans.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={handleResetChat}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-all text-xs"
            title="Reset to new conversation"
          >
            <RefreshCw className="w-3 h-3 text-slate-400" />
            <span>New Chat</span>
          </button>
          <div className="flex items-center space-x-1.5 bg-slate-950/80 border border-slate-800 px-3 py-1.5 rounded-xl text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Live DB</span>
          </div>
        </div>
      </div>

      {/* Starter Prompts */}
      <div className="shrink-0 flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        {STARTER_PROMPTS.map((prompt) => {
          const Icon = prompt.icon;
          return (
            <button
              key={prompt.label}
              onClick={() => handleSend(prompt.label)}
              disabled={loading}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-all whitespace-nowrap shrink-0 shadow-sm disabled:opacity-50 text-[11px]"
            >
              <Icon className="w-3.5 h-3.5 text-blue-400" />
              <span>{prompt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Conversation Window (Scrollable area) */}
      <div className="flex-1 overflow-y-auto bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-5">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} space-y-2`}
          >
            {msg.sender === 'user' ? (
              <div className="flex items-center space-x-2 text-[11px] text-slate-500 px-1">
                <span>You</span>
                <span>&bull;</span>
                <span>{msg.timestamp}</span>
              </div>
            ) : (
              <div className="flex items-center space-x-2 text-[11px] text-slate-400 px-1">
                <div className="w-5 h-5 rounded-md bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white text-[10px] shadow-sm">
                  <Bot className="w-3 h-3" />
                </div>
                <span className="font-semibold text-slate-300">FinPilot Copilot</span>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-medium bg-blue-500/10 text-blue-300 border border-blue-500/20">
                  {msg.provider === 'external-llm' ? 'Gemini 1.5' : 'Deterministic Engine'}
                </span>
                <span className="text-slate-500">&bull; {msg.timestamp}</span>
              </div>
            )}

            <div
              className={`max-w-2xl rounded-2xl p-4 sm:p-5 space-y-3 text-xs leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-slate-950 border border-slate-800/90 text-slate-200'
              }`}
            >
              {/* Zero-Hallucination Grounded Provenance Card */}
              {msg.verifiedFacts && msg.verifiedFacts.length > 0 && (
                <div className="mb-3 p-3 rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 via-slate-900/60 to-slate-950/80 text-xs shadow-sm">
                  <div className="flex items-center justify-between pb-1.5 border-b border-emerald-500/20 mb-2">
                    <div className="flex items-center gap-1.5 text-emerald-400 font-semibold text-[11px]">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Zero-Hallucination Verified Data</span>
                    </div>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 font-mono border border-emerald-500/20">
                      Deterministic AWS API
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    {msg.verifiedFacts.map((fact, fIdx) => (
                      <div key={fIdx} className="bg-slate-900/80 border border-slate-800/80 rounded-lg p-2 flex flex-col justify-between">
                        <span className="text-slate-400 text-[10px] font-medium">{fact.label}</span>
                        <div className="flex items-baseline justify-between mt-1">
                          <span className="text-emerald-300 font-bold font-mono text-xs">{fact.value}</span>
                          <span className="text-[9px] text-slate-500 truncate ml-1">{fact.sourceApi}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {msg.loggedToolCalls && msg.loggedToolCalls.length > 0 && (
                    <div className="mt-2 pt-1.5 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
                      <span className="flex items-center gap-1 font-mono text-[9px] text-slate-400">
                        <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                        Audit Log: {msg.loggedToolCalls[0]}
                      </span>
                      <span className="text-[9px] text-slate-500">Tamper-Proof Audit</span>
                    </div>
                  )}
                </div>
              )}

              {/* Message text formatted with MarkdownViewer */}
              {msg.sender === 'user' ? (
                <div className="whitespace-pre-wrap font-medium">{msg.text}</div>
              ) : (
                <MarkdownViewer content={msg.text} />
              )}

              {/* Code Snippet Card if present */}
              {msg.codeSnippet && (
                <div className="mt-3 space-y-1.5 border border-slate-800 rounded-xl overflow-hidden bg-slate-900">
                  <div className="bg-slate-950 px-3 py-2 border-b border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-slate-400 flex items-center space-x-1.5">
                      <Terminal className="w-3.5 h-3.5 text-blue-400" />
                      <span>{msg.codeSnippet.title}</span>
                    </span>
                    <button
                      onClick={() => handleCopy(msg.id, msg.codeSnippet!.code)}
                      className="flex items-center space-x-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors text-[10px]"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="p-3 text-[11px] font-mono text-cyan-300 overflow-x-auto">
                    <code>{msg.codeSnippet.code}</code>
                  </pre>
                </div>
              )}

              {/* Deep Links into platform */}
              {msg.referencedLinks && msg.referencedLinks.length > 0 && (
                <div className="pt-2 border-t border-slate-800/80 flex flex-wrap gap-2 text-[11px]">
                  {msg.referencedLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="inline-flex items-center space-x-1 text-blue-400 hover:text-blue-300 underline font-medium"
                    >
                      <span>{link.label}</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Contextual Follow-up Suggestions */}
            {msg.suggestions && msg.suggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1 max-w-2xl">
                {msg.suggestions.map((sugg) => (
                  <button
                    key={sugg}
                    onClick={() => handleSend(sugg)}
                    disabled={loading}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800/90 text-slate-400 hover:text-white hover:border-slate-700 transition-all text-left flex items-center space-x-1"
                  >
                    <span>{sugg}</span>
                    <ArrowRight className="w-3 h-3 text-slate-500" />
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Loading Bubble */}
        {loading && (
          <div className="flex items-center space-x-2 text-xs text-slate-400 bg-slate-950 border border-slate-800 px-4 py-3 rounded-2xl w-fit">
            <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
            <span>AI Copilot is analyzing live database cost snapshots & playbooks...</span>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Query Input Box (Pinned to bottom) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="shrink-0 relative flex items-center pt-1"
      >
        <input
          type="text"
          value={inputPrompt}
          onChange={(e) => setInputPrompt(e.target.value)}
          placeholder="Ask a question about your AWS costs, anomalies, or architecture..."
          disabled={loading}
          className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-2xl px-4 py-3.5 pr-24 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none shadow-lg"
        />

        <button
          type="submit"
          disabled={!inputPrompt.trim() || loading}
          className="absolute right-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-semibold text-xs flex items-center space-x-1.5 shadow transition-all"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <>
              <span>Ask</span>
              <Send className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
