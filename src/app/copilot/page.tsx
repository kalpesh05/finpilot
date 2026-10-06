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
  Zap,
  Plus,
  Trash2,
  Clock,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Search
} from 'lucide-react';
import MarkdownViewer from '@/components/MarkdownViewer';
import { useChat, ChatMessage } from '@/lib/chat-context';

const STARTER_PROMPTS = [
  { label: 'Why did NAT Gateway spike?', icon: AlertTriangle },
  { label: 'Show 1-click zero-downtime quick wins', icon: Zap },
  { label: 'How much can we save with Savings Plans?', icon: Coins },
  { label: 'Generate Terraform to upgrade gp2 to gp3', icon: Terminal },
  { label: 'Audit Kubernetes cluster waste', icon: Cpu },
];

export default function CopilotPage() {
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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState(true);
  const [sessionSearch, setSessionSearch] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (messageText?: string) => {
    const textToSend = messageText || inputPrompt;
    if (!textToSend.trim() || loading) return;

    setInputPrompt('');
    await sendMessage(textToSend, '/copilot');
  };

  const handleNewChat = () => {
    createNewSession();
    setInputPrompt('');
  };

  const handleCopy = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(sessionSearch.toLowerCase())
  );

  return (
    <div className="h-[calc(100vh-120px)] flex flex-col sm:flex-row gap-4 max-w-7xl mx-auto">
      {/* ── Left Sidebar: Conversations History ───────────────────────────── */}
      <aside
        className={`
          flex flex-col bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden transition-all duration-200 shrink-0
          ${showSidebar ? 'w-full sm:w-72 lg:w-80 h-48 sm:h-auto' : 'w-auto h-auto hidden sm:flex'}
        `}
      >
        {/* Sidebar Header */}
        <div className="p-3.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-950/60">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-blue-400" />
            <span className="text-xs font-bold text-white tracking-tight">Conversations</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-800 text-slate-400 border border-slate-700">
              {sessions.length}
            </span>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-sm transition-all"
            title="Start a new chat"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Search Chats */}
        <div className="p-2.5 border-b border-slate-800/80 bg-slate-950/30">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={sessionSearch}
              onChange={(e) => setSessionSearch(e.target.value)}
              placeholder="Filter chats..."
              className="w-full bg-[#060a14] border border-slate-800 rounded-xl pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1.5 min-h-0">
          {filteredSessions.map((sess) => {
            const isActive = sess.id === activeSessionId;
            const userMsgCount = sess.messages.filter((m) => m.sender === 'user').length;
            const updatedDate = new Date(sess.updatedAt).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={sess.id}
                className={`group rounded-xl p-2.5 border transition-all flex items-center justify-between text-left cursor-pointer ${
                  isActive
                    ? 'bg-blue-950/40 border-blue-500/50 text-white shadow-sm'
                    : 'bg-slate-900/40 border-slate-800/70 hover:border-slate-700 text-slate-300 hover:bg-slate-800/40'
                }`}
                onClick={() => switchSession(sess.id)}
              >
                <div className="min-w-0 flex-1 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold truncate block">
                      {sess.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                    <Clock className="w-3 h-3 text-slate-500 shrink-0" />
                    <span>{updatedDate}</span>
                    <span>&bull;</span>
                    <span>{userMsgCount} msg{userMsgCount === 1 ? '' : 's'}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteSession(sess.id);
                  }}
                  title="Delete chat"
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 transition-all shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}

          {filteredSessions.length === 0 && (
            <div className="text-center py-6 text-xs text-slate-500">
              No conversations found.
            </div>
          )}
        </div>

        {/* Cloud Sync Footer Notice */}
        <div className="p-2.5 border-t border-slate-800/80 bg-slate-950/60 text-[11px] text-slate-400 shrink-0">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-300 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Cloud DB Synced
            </span>
            <span className="text-[10px] text-slate-500 font-mono">30-day history</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1 leading-snug">
            Available across devices &amp; private windows. Continue where you left off anytime.
          </p>
        </div>
      </aside>

      {/* ── Main Chat Area ────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col h-full min-w-0 space-y-3">
        {/* Top Header Card */}
        <div className="shrink-0 bg-gradient-to-r from-blue-950/40 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSidebar((prev) => !prev)}
                className="sm:hidden px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-medium"
              >
                {showSidebar ? 'Hide Chats' : 'Show Chats'}
              </button>
              <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <Bot className="w-3.5 h-3.5" />
                <span>AI FinOps & DevOps Copilot</span>
              </div>
            </div>
            <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
              {currentSession?.title || 'Conversational Cloud Intelligence'}
            </h1>
            <p className="text-xs text-slate-400 max-w-xl truncate">
              Live spend analysis, anomaly hunter, Kubernetes waste audit, and Terraform scripts.
            </p>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={handleNewChat}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-all text-xs shadow-sm"
              title="Start a new conversation"
            >
              <Plus className="w-3.5 h-3.5 text-blue-400" />
              <span>New Chat</span>
            </button>
            <div className="flex items-center space-x-1.5 bg-slate-950/80 border border-slate-800 px-3 py-1.5 rounded-xl text-xs text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Persistent Storage Active</span>
            </div>
          </div>
        </div>

        {/* Starter Prompts */}
        <div className="shrink-0 flex items-center gap-2 overflow-x-auto pb-1 text-xs scrollbar-none">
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
                    : 'bg-slate-950 border border-slate-800/90 text-slate-200 shadow-sm'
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
    </div>
  );
}
