'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import {
  Bot,
  X,
  Send,
  Sparkles,
  Search,
  BookOpen,
  MessageSquare,
  HelpCircle,
  Copy,
  Check,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Loader2
} from 'lucide-react';
import { CLOUD_GLOSSARY, CloudGlossaryItem } from '@/lib/cloud-glossary';
import { TAB_GUIDES } from '@/lib/tab-guides';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  codeSnippet?: {
    language: string;
    title: string;
    code: string;
  };
}

export default function AmbientCopilotDrawer() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'glossary'>('chat');

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Glossary state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [expandedGlossaryId, setExpandedGlossaryId] = useState<string | null>(null);

  // Contextual initial greeting based on active route
  useEffect(() => {
    const currentGuide = TAB_GUIDES[pathname];
    const initialText = currentGuide
      ? `👋 **Hi there!** I see you are on **${currentGuide.title}**.\n\nAsk me any question about your cloud costs, or how to fix issues on this page in plain English!`
      : `👋 **Hi there!** I'm your FinPilot Cloud Assistant.\n\nAsk me any question about your AWS spend, Kubernetes pods, or 1-click optimization fixes.`;

    setMessages([
      {
        id: 'welcome',
        sender: 'assistant',
        text: initialText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, [pathname]);

  // Auto-scroll chat
  useEffect(() => {
    if (isOpen && activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen, activeTab]);

  // Handle send message
  const handleSend = async (customPrompt?: string) => {
    const promptToSend = customPrompt || inputPrompt;
    if (!promptToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: promptToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt('');
    setLoading(true);

    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: promptToSend }),
      });
      const data = await res.json();

      if (data.reply) {
        const assistantMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          sender: 'assistant',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          codeSnippet: data.codeSnippet,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } else {
        throw new Error(data.error || 'Failed to get response');
      }
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          sender: 'assistant',
          text: `⚠️ **Error**: ${e.message || 'Could not connect to AI Copilot.'}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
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
          fixed bottom-5 right-5 z-40 flex items-center gap-2 px-3.5 py-2.5 rounded-full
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
          <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="FinPilot Assistant & Cloud Q&A Drawer"
              className="w-screen max-w-md sm:max-w-lg bg-[#0c1220] border-l border-slate-800 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-250"
            >
              {/* Top Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/80 bg-slate-900/50">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-600/20">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white leading-tight">FinPilot Assistant</h3>
                    <span className="text-[11px] text-slate-400">Contextual Cloud & FinOps Q&A</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close assistant drawer"
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tab Navigation */}
              <div className="flex border-b border-slate-800/80 bg-slate-950/60 px-4 pt-2 gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('chat')}
                  className={`
                    flex items-center gap-2 pb-2.5 px-3 text-xs font-medium border-b-2 transition-all
                    ${activeTab === 'chat'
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
                  onClick={() => setActiveTab('glossary')}
                  className={`
                    flex items-center gap-2 pb-2.5 px-3 text-xs font-medium border-b-2 transition-all
                    ${activeTab === 'glossary'
                      ? 'border-blue-500 text-blue-400 font-semibold'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                    }
                  `}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Cloud Glossary & FAQ</span>
                </button>
              </div>

              {/* ── TAB 1: AI Copilot Chat ─────────────────────────────────── */}
              {activeTab === 'chat' && (
                <div className="flex-1 flex flex-col min-h-0">
                  {/* Messages Area */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`
                            max-w-[88%] rounded-2xl px-4 py-3 leading-relaxed
                            ${msg.sender === 'user'
                              ? 'bg-blue-600 text-white rounded-br-none'
                              : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-none shadow-sm'
                            }
                          `}
                        >
                          <div className="whitespace-pre-wrap">{msg.text}</div>

                          {msg.codeSnippet && (
                            <div className="mt-3 rounded-lg overflow-hidden border border-slate-800 bg-[#080d1a]">
                              <div className="flex items-center justify-between px-3 py-1.5 bg-slate-850/80 border-b border-slate-800 text-[10px] text-slate-400 font-mono">
                                <span>{msg.codeSnippet.title}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(msg.codeSnippet!.code, msg.id)}
                                  className="flex items-center gap-1 text-slate-400 hover:text-slate-200"
                                >
                                  {copiedCode === msg.id ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  <span>{copiedCode === msg.id ? 'Copied' : 'Copy'}</span>
                                </button>
                              </div>
                              <pre className="p-3 text-[11px] font-mono text-slate-300 overflow-x-auto">
                                <code>{msg.codeSnippet.code}</code>
                              </pre>
                            </div>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500 mt-1 px-1">
                          {msg.timestamp}
                        </span>
                      </div>
                    ))}

                    {loading && (
                      <div className="flex items-center gap-2 text-slate-400 text-xs py-2">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                        <span>Analyzing live cloud telemetry...</span>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Starter Suggestions */}
                  <div className="px-4 py-2 border-t border-slate-800/60 bg-slate-950/40 flex flex-wrap gap-1.5">
                    {[
                      'Why did NAT Gateway spike?',
                      'How to upgrade gp2 to gp3?',
                      'What is our month-end forecast?',
                    ].map((prompt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSend(prompt)}
                        className="text-[10px] px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-blue-300 hover:border-blue-500/40 transition-colors"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>

                  {/* Prompt Input Box */}
                  <div className="p-3 border-t border-slate-800 bg-slate-900/60">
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
                        placeholder="Ask about this tab, cloud costs, or fixes..."
                        className="w-full bg-[#080d1a] border border-slate-700/80 rounded-xl pl-3 pr-10 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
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
                      placeholder="Search concepts (e.g. NAT Gateway, gp3, IOPS)..."
                      className="w-full bg-[#080d1a] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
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
