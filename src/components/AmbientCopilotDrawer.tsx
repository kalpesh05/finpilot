'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Bot,
  X,
  Send,
  Sparkles,
  Search,
  BookOpen,
  MessageSquare,
  Copy,
  Check,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Loader2,
  RefreshCw,
  Plus,
  Trash2,
  Clock,
  Cpu,
  Database,
  Layers,
  Zap,
  Globe,
  ShieldCheck,
  CheckCircle2,
  FileCode,
  Sparkle
} from 'lucide-react';
import { CLOUD_GLOSSARY } from '@/lib/cloud-glossary';
import { TAB_GUIDES } from '@/lib/tab-guides';
import MarkdownViewer from '@/components/MarkdownViewer';
import { useChat, ChatMessage } from '@/lib/chat-context';

export default function AmbientCopilotDrawer() {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'glossary'>('chat');
  const [showHistory, setShowHistory] = useState(false);

  // Chat state from persistent context
  const {
    sessions,
    activeSessionId,
    currentSession,
    messages,
    loading,
    sendMessage,
    createNewSession,
    switchSession,
    deleteSession,
  } = useChat();

  const [inputPrompt, setInputPrompt] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [copiedTextId, setCopiedTextId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Glossary state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [expandedGlossaryId, setExpandedGlossaryId] = useState<string | null>(null);

  const currentGuide = TAB_GUIDES[pathname];

  // Listen for global open events from Header, QuickWins, or other components
  useEffect(() => {
    const handleOpenCopilot = (e: any) => {
      setIsOpen(true);
      setActiveTab('chat');
      setShowHistory(false);
      if (e?.detail?.prompt) {
        setTimeout(() => {
          sendMessage(e.detail.prompt, pathname);
        }, 100);
      }
    };
    window.addEventListener('finpilot-open-copilot', handleOpenCopilot);
    return () => window.removeEventListener('finpilot-open-copilot', handleOpenCopilot);
  }, [pathname, sendMessage]);

  // Auto-scroll chat
  useEffect(() => {
    if (isOpen && activeTab === 'chat' && !showHistory) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen, activeTab, showHistory]);

  function getContextualPrompts(path: string) {
    if (path.includes('data-transfer')) {
      return [
        'Why did NAT Gateway spike?',
        'What about RDS and ECS for production?',
        'How to eliminate Inter-AZ transfer fees?',
        'Explain S3 Gateway Endpoint setup',
      ];
    }
    if (path.includes('database-tuner')) {
      return [
        'What about RDS and ECS for production?',
        'How to upgrade io1 to gp3 storage?',
        'Aurora Serverless v2 vs RDS Multi-AZ?',
        'How to eliminate dev Multi-AZ waste?',
      ];
    }
    if (path.includes('kubernetes') || path.includes('k8s')) {
      return [
        'Audit Kubernetes cluster waste',
        'How does Karpenter save money?',
        'Show overprovisioned pod CPU limits',
      ];
    }
    if (path.includes('savings-plans') || path.includes('sp-autopilot')) {
      return [
        'How much can we save with Savings Plans?',
        'What is our break-even on 3-year plan?',
        'Compute Savings Plan vs EC2 Instance Plan?',
      ];
    }
    if (path.includes('anomalies')) {
      return [
        'Why did NAT Gateway spike?',
        'How does Z-score anomaly detection work?',
        'Show 1-click zero-downtime quick wins',
      ];
    }
    return [
      'What about RDS and ECS for production?',
      'Why did NAT Gateway spike?',
      'Show 1-click zero-downtime quick wins',
      'How much can we save with Savings Plans?',
    ];
  }

  // Handle send message
  const handleSend = async (customPrompt?: string) => {
    const promptToSend = customPrompt || inputPrompt;
    if (!promptToSend.trim() || loading) return;

    setInputPrompt('');
    setShowHistory(false);
    await sendMessage(promptToSend, pathname);
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTextId(id);
    setTimeout(() => setCopiedTextId(null), 2000);
  };

  const handleStartNewChat = () => {
    createNewSession(undefined, currentGuide?.title);
    setShowHistory(false);
    setInputPrompt('');
  };

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // Filter glossary items
  const categories = ['All', 'Billing & Cost', 'Compute & EC2', 'Storage & S3', 'Databases', 'Networking', 'Kubernetes'];
  const filteredGlossary = CLOUD_GLOSSARY.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch =
      item.term.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.simpleExplanation.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <>
      {/* ── Floating Helper Trigger ───────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open AI FinOps Copilot and Cloud Q&A"
        className={`
          fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex items-center gap-2 px-3.5 py-2.5 rounded-full
          bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 text-white font-medium text-xs
          shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-105 active:scale-95
          transition-all duration-200 border border-blue-400/30 group
          ${isOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}
        `}
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-300" />
        </span>
        <Bot className="w-4 h-4 text-white" />
        <span className="font-semibold tracking-tight">Ask FinPilot</span>
      </button>

      {/* ── Slide-Over Drawer & Backdrop ──────────────────────────────────── */}
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in"
          />

          {/* Drawer Panel */}
          <div className="fixed inset-y-0 right-0 flex max-w-full pl-0 sm:pl-10">
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="FinPilot Assistant & Cloud Q&A Drawer"
              className="w-screen max-w-md sm:max-w-xl bg-[#090d16] border-l border-slate-800 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-250"
            >
              {/* Top Header */}
              <div className="px-4 py-3.5 border-b border-slate-800/80 bg-slate-900/70 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-blue-600/20">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white leading-tight">FinPilot Assistant</h3>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Live Agent
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">Context-Aware FinOps & Cloud Architecture</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* New Chat Button */}
                    <button
                      type="button"
                      onClick={handleStartNewChat}
                      title="Start a new conversation"
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">New Chat</span>
                    </button>

                    {/* History Toggle Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setShowHistory((prev) => !prev);
                        setActiveTab('chat');
                      }}
                      title="Conversation History"
                      className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium border transition-colors ${
                        showHistory
                          ? 'bg-slate-800 text-white border-slate-700'
                          : 'bg-slate-900 text-slate-400 hover:text-white border-slate-800'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span className="text-[11px]">({sessions.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      aria-label="Close assistant drawer"
                      className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors ml-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Active Route Context Badge */}
                {currentGuide && (
                  <div className="flex items-center justify-between bg-slate-950/80 border border-slate-800/80 rounded-lg px-2.5 py-1 text-[11px]">
                    <div className="flex items-center gap-1.5 text-slate-400 truncate">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shrink-0" />
                      <span className="text-slate-400">Active Screen:</span>
                      <span className="font-semibold text-slate-200 truncate">{currentGuide.title}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono shrink-0">{pathname}</span>
                  </div>
                )}
              </div>

              {/* Tab Navigation */}
              <div className="flex border-b border-slate-800/80 bg-slate-950/60 px-4 pt-2 gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('chat');
                    setShowHistory(false);
                  }}
                  className={`
                    flex items-center gap-2 pb-2.5 px-3 text-xs font-medium border-b-2 transition-all
                    ${activeTab === 'chat' && !showHistory
                      ? 'border-blue-500 text-blue-400 font-semibold'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                    }
                  `}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>AI Copilot</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('chat');
                    setShowHistory(true);
                  }}
                  className={`
                    flex items-center gap-2 pb-2.5 px-3 text-xs font-medium border-b-2 transition-all
                    ${activeTab === 'chat' && showHistory
                      ? 'border-blue-500 text-blue-400 font-semibold'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                    }
                  `}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>History ({sessions.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('glossary');
                    setShowHistory(false);
                  }}
                  className={`
                    flex items-center gap-2 pb-2.5 px-3 text-xs font-medium border-b-2 transition-all
                    ${activeTab === 'glossary'
                      ? 'border-blue-500 text-blue-400 font-semibold'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                    }
                  `}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Cloud Glossary</span>
                </button>
              </div>

              {/* ── TAB 1: AI Copilot Chat (Normal or History view) ─────────── */}
              {activeTab === 'chat' && showHistory && (
                <div className="flex-1 flex flex-col min-h-0 p-4 space-y-3 overflow-y-auto">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="text-xs font-semibold text-slate-300">Saved Conversations</span>
                    <button
                      type="button"
                      onClick={handleStartNewChat}
                      className="text-xs px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1 shadow-sm font-medium"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Start New Chat</span>
                    </button>
                  </div>

                  {/* Cloud Retention Notice */}
                  <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl p-2.5 text-[11px] text-slate-400 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                      <span className="text-slate-300 font-medium">Cloud DB Synced</span>
                      <span className="text-slate-500">&bull; Pick up where you left off</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">30-day history</span>
                  </div>

                  <div className="space-y-2">
                    {sessions.map((sess) => {
                      const isActive = sess.id === activeSessionId;
                      const msgCount = sess.messages.filter((m) => m.sender === 'user').length;
                      const updatedDate = new Date(sess.updatedAt).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      });

                      return (
                        <div
                          key={sess.id}
                          className={`group rounded-xl p-3 border transition-all flex items-center justify-between ${
                            isActive
                              ? 'bg-blue-950/40 border-blue-500/40 text-white'
                              : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              switchSession(sess.id);
                              setShowHistory(false);
                            }}
                            className="flex-1 text-left min-w-0 pr-2"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium truncate block">{sess.title}</span>
                              {isActive && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 font-semibold shrink-0">
                                  Current
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                              <span>{msgCount} question{msgCount === 1 ? '' : 's'}</span>
                              <span>&bull;</span>
                              <span>{updatedDate}</span>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteSession(sess.id);
                            }}
                            title="Delete this conversation"
                            className="opacity-60 hover:opacity-100 p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 transition-colors shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'chat' && !showHistory && (
                <div className="flex-1 flex flex-col min-h-0">
                  {/* Current Session Title Header Strip */}
                  <div className="px-4 py-1.5 bg-slate-950/40 border-b border-slate-850 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate max-w-[320px] text-slate-300 font-medium">
                      {currentSession?.title || 'Active Conversation'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowHistory(true)}
                      className="text-blue-400 hover:text-blue-300 flex items-center gap-1 hover:underline text-[10px]"
                    >
                      <span>Past Chats</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Messages Area */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                      >
                        {msg.sender === 'user' ? (
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mb-1 px-1">
                            <span>You</span>
                            <span>&bull;</span>
                            <span>{msg.timestamp}</span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between w-full max-w-[92%] sm:max-w-[90%] mb-1.5 px-1">
                            <div className="flex items-center gap-2">
                              <div className="w-5 h-5 rounded-md bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white text-[10px] shadow-sm">
                                <Bot className="w-3 h-3" />
                              </div>
                              <span className="font-semibold text-slate-300 text-[11px]">FinPilot Copilot</span>
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-blue-500/10 text-blue-300 border border-blue-500/20">
                                {msg.provider === 'external-llm' ? 'Gemini 1.5' : 'Deterministic Engine'}
                              </span>
                              <span className="text-[10px] text-slate-500">&bull; {msg.timestamp}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyText(msg.text, msg.id)}
                              title="Copy answer text"
                              className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors flex items-center gap-1 text-[10px]"
                            >
                              {copiedTextId === msg.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-400" />
                                  <span className="text-emerald-400 text-[9px]">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span className="text-[9px]">Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        <div
                          className={`
                            max-w-[92%] sm:max-w-[90%] rounded-2xl px-4 py-3 leading-relaxed
                            ${msg.sender === 'user'
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-br-none shadow-md'
                              : 'bg-slate-900/90 border border-slate-800 text-slate-200 rounded-bl-none shadow-sm'
                            }
                          `}
                        >
                          {msg.sender === 'user' ? (
                            <div className="whitespace-pre-wrap font-medium">{msg.text}</div>
                          ) : (
                            <>
                              {/* Zero-Hallucination Grounded Provenance Card */}
                              {msg.verifiedFacts && msg.verifiedFacts.length > 0 && (
                                <div className="mb-3 p-2.5 rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 via-slate-900/60 to-slate-950/80 text-xs shadow-sm">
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
                                      <div key={fIdx} className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2 flex flex-col justify-between">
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
                                        <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                                        Audit Log: {msg.loggedToolCalls[0]}
                                      </span>
                                      <span className="text-[9px] text-slate-500">Tamper-Proof Audit</span>
                                    </div>
                                  )}
                                </div>
                              )}

                              <MarkdownViewer content={msg.text} />
                            </>
                          )}

                          {/* Actionable Code Snippet Card */}
                          {msg.codeSnippet && (
                            <div className="mt-3 rounded-lg overflow-hidden border border-slate-800 bg-[#060a14]">
                              <div className="flex items-center justify-between px-3 py-1.5 bg-slate-950 border-b border-slate-800 text-[10px] text-slate-400 font-mono">
                                <span className="font-semibold text-slate-300">{msg.codeSnippet.title}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(msg.codeSnippet!.code, msg.id)}
                                  className="flex items-center gap-1 text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-850 transition-colors"
                                >
                                  {copiedCode === msg.id ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-400" />
                                      <span className="text-emerald-400">Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>
                              </div>
                              <pre className="p-3 text-[11px] font-mono text-cyan-200 overflow-x-auto">
                                <code>{msg.codeSnippet.code}</code>
                              </pre>
                            </div>
                          )}

                          {/* Clickable Referenced Platform Links */}
                          {msg.referencedLinks && msg.referencedLinks.length > 0 && (
                            <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap gap-1.5">
                              {msg.referencedLinks.map((link) => (
                                <Link
                                  key={link.href}
                                  href={link.href}
                                  onClick={() => setIsOpen(false)}
                                  className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-md bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/20 transition-colors font-medium"
                                >
                                  <span>{link.label}</span>
                                  <ExternalLink className="w-3 h-3 text-blue-400" />
                                </Link>
                              ))}
                            </div>
                          )}

                          {/* Dynamic Contextual Follow-up Suggestions */}
                          {msg.suggestions && msg.suggestions.length > 0 && (
                            <div className="mt-3 pt-2 border-t border-slate-800/60 flex flex-wrap gap-1.5">
                              {msg.suggestions.map((sugg, sIdx) => (
                                <button
                                  key={sIdx}
                                  type="button"
                                  onClick={() => handleSend(sugg)}
                                  className="text-[10px] px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 hover:border-blue-500/50 hover:bg-blue-950/40 text-slate-300 hover:text-white transition-all flex items-center gap-1 text-left group"
                                >
                                  <span>{sugg}</span>
                                  <ArrowRight className="w-2.5 h-2.5 text-slate-500 group-hover:text-blue-400 shrink-0" />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}

                    {loading && (
                      <div className="flex items-center gap-2 text-slate-400 text-xs py-2 bg-slate-900/60 border border-slate-800/80 px-3.5 py-2.5 rounded-2xl w-fit animate-pulse">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                        <span>Analyzing live cloud telemetry and architecture...</span>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Contextual Quick Starters & Topic Pills */}
                  <div className="px-3.5 py-2 border-t border-slate-800/60 bg-slate-950/60 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                    <span className="text-[10px] font-semibold uppercase text-slate-500 shrink-0 mr-1">
                      Quick:
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSend('Why is my AWS bill high and how to reduce it?')}
                      className="text-[10px] px-2.5 py-1 rounded-full bg-blue-950/50 border border-blue-800/50 text-blue-300 hover:bg-blue-900/60 transition-colors whitespace-nowrap shrink-0 font-medium"
                    >
                      🎯 Reduce Bill
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSend('Show 1-click zero-downtime quick wins')}
                      className="text-[10px] px-2.5 py-1 rounded-full bg-amber-950/50 border border-amber-800/50 text-amber-300 hover:bg-amber-900/60 transition-colors whitespace-nowrap shrink-0 font-medium"
                    >
                      ⚡ Quick Wins
                    </button>
                    {getContextualPrompts(pathname).map((prompt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSend(prompt)}
                        className="text-[10px] px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-blue-300 hover:border-blue-500/40 transition-colors whitespace-nowrap shrink-0"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>

                  {/* Prompt Input Box */}
                  <div className="p-3 border-t border-slate-800 bg-slate-900/70">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSend();
                      }}
                      className="relative flex items-center"
                    >
                      <input
                        type="text"
                        value={inputPrompt}
                        onChange={(e) => setInputPrompt(e.target.value)}
                        placeholder="Ask about this tab, RDS & ECS, cost spikes, or architecture..."
                        className="w-full bg-[#060a14] border border-slate-700/80 rounded-xl pl-3.5 pr-10 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors shadow-inner"
                      />
                      <button
                        type="submit"
                        disabled={!inputPrompt.trim() || loading}
                        aria-label="Send message"
                        className="absolute right-2 text-blue-400 hover:text-blue-300 disabled:text-slate-600 transition-colors p-1"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* ── TAB 2: Searchable Cloud Glossary ───────────────────────── */}
              {activeTab === 'glossary' && (
                <div className="flex-1 flex flex-col min-h-0 p-4 space-y-3">
                  {/* Search Bar */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search concepts (e.g. NAT Gateway, gp3, IOPS, RDS)..."
                      className="w-full bg-[#060a14] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {/* Category Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`
                          text-[10px] font-medium px-2.5 py-1 rounded-lg border whitespace-nowrap transition-colors
                          ${selectedCategory === cat
                            ? 'bg-blue-600/20 text-blue-300 border-blue-500/40'
                            : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-850'
                          }
                        `}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {/* Glossary List */}
                  <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                    {filteredGlossary.map((item) => {
                      const isExpanded = expandedGlossaryId === item.id;

                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3.5 transition-colors hover:border-slate-700"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedGlossaryId(isExpanded ? null : item.id)
                            }
                            className="w-full flex items-center justify-between text-left"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-xs text-white">
                                  {item.term}
                                </span>
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                                  {item.category}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                                {item.simpleExplanation}
                              </p>
                            </div>
                            <ChevronRight
                              className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                                isExpanded ? 'rotate-90 text-blue-400' : ''
                              }`}
                            />
                          </button>

                          {isExpanded && (
                            <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-2 text-xs animate-in fade-in duration-150">
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                                  Why It Matters:
                                </span>
                                <p className="text-slate-300 text-[11px] leading-relaxed">
                                  {item.whyItMatters}
                                </p>
                              </div>

                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-0.5">
                                  Financial ROI / Cost Impact:
                                </span>
                                <p className="text-slate-300 text-[11px] leading-relaxed">
                                  {item.costImpact}
                                </p>
                              </div>

                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block mb-0.5">
                                  Common Mistake to Avoid:
                                </span>
                                <p className="text-amber-300/90 text-[11px] leading-relaxed">
                                  {item.commonMistake}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTab('chat');
                                  setShowHistory(false);
                                  handleSend(`Explain ${item.term} in more detail and tell me how to check if we are wasting money on it.`);
                                }}
                                className="mt-2 text-xs font-medium text-blue-400 hover:text-blue-300 flex items-center gap-1"
                              >
                                <span>Ask Copilot about {item.term}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {filteredGlossary.length === 0 && (
                      <div className="text-center py-8 text-slate-500 text-xs">
                        No cloud terms found matching &quot;{searchQuery}&quot;.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}
    </>
  );
}
