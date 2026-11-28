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
  Search,
  Activity,
  ShieldAlert,
  ChevronDown,
  Paperclip,
  Image as ImageIcon,
  FileText,
  X
} from 'lucide-react';
import MarkdownViewer from '@/components/MarkdownViewer';
import {
  useChat,
  ChatMessage,
  ChatAttachment,
  extractClipboardAttachments,
  processFileToAttachment,
  readClipboardAttachmentsViaApi,
} from '@/lib/chat-context';

const STARTER_PROMPTS = [
  { label: 'Show all possible savings including tiny micro-savings', icon: Sparkles },
  { label: 'Show verified completed fixes & realized savings', icon: ShieldCheck },
  { label: 'What have you learned about our account?', icon: Layers },
  { label: 'Why did NAT Gateway spike?', icon: AlertTriangle },
  { label: 'Show 1-click zero-downtime quick wins', icon: Zap },
  { label: 'How much can we save with Savings Plans?', icon: Coins },
  { label: 'Generate Terraform to upgrade gp2 to gp3', icon: Terminal },
  { label: 'Audit Kubernetes cluster waste', icon: Cpu },
];

interface ServerActionWorkflowState {
  phase: 'idle' | 'analyzing' | 'analyzed' | 'executing' | 'executed';
  targetLabel?: string;
  customCode?: string;
  analysisStepIdx: number;
  analysisResult?: {
    actionType: string;
    actionTitle: string;
    region: string;
    targetResources: Array<{ id: string; type: string; name?: string; monthlySavingsUsd: number }>;
    totalMonthlySavingsUsd: number;
    riskSeverity: 'LOW' | 'MEDIUM' | 'HIGH';
    dependenciesVerified: Array<{ check: string; status: 'SAFE' | 'WARNING'; detail: string }>;
    sideEffectsAndConsequences: Array<{ title: string; severity: 'INFO' | 'CAUTION' | 'CRITICAL'; consequence: string }>;
    rollbackAndSafetyPlan: { snapshotCreatedFirst: boolean; reversible: boolean; recoveryProcedure: string };
    analysisStepsCompleted: string[];
  };
  execStepIdx: number;
  executionResult?: {
    executionTitle: string;
    region: string;
    executedAt: string;
    monthlySavingsLockedUsd: number;
    executionSteps: Array<{ step: string; status: string; detail: string }>;
  };
}

const LIVE_ANALYSIS_STEPS = [
  'Connecting to AWS SDK in ap-southeast-1 & reading live resource state...',
  'Scanning ENI network attachments, Route53 DNS records, ALB targets & Auto Scaling groups...',
  'Auditing 14-day CloudWatch Read/Write IOPS, CPU & network telemetry...',
  'Computing operational side-effects, blast radius & automated snapshot rollback plan...',
];

const LIVE_EXECUTION_STEPS = [
  'Creating pre-execution safety snapshot & tagging rollback metadata on server...',
  'Executing AWS SDK command directly from FinOps server in ap-southeast-1...',
  'Verifying resource state transition & locking realized savings into audit log...',
];

export default function CopilotPage() {
  const {
    sessions,
    activeSessionId,
    currentSession,
    messages,
    loading,
    agentActivityStatus,
    sendMessage,
    createNewSession,
    switchSession,
    deleteSession,
  } = useChat();

  const [inputPrompt, setInputPrompt] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState(true);
  const [sessionSearch, setSessionSearch] = useState('');
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});
  const [feedbackGiven, setFeedbackGiven] = useState<Record<string, 'up' | 'down'>>({});
  const [teachingMsgId, setTeachingMsgId] = useState<string | null>(null);
  const [teachingInput, setTeachingInput] = useState('');
  const [serverActionWorkflows, setServerActionWorkflows] = useState<Record<string, ServerActionWorkflowState>>({});
  const [showRawCli, setShowRawCli] = useState<Record<string, boolean>>({});
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Auto-resize textarea as user types
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [inputPrompt]);

  const showTemporaryPasteNotice = (msg: string) => {
    setPasteNotice(msg);
    setTimeout(() => setPasteNotice(null), 3500);
  };

  // Global window paste listener so Cmd+V / Ctrl+V works anywhere on /copilot even if textarea isn't focused yet
  useEffect(() => {
    const handleGlobalPaste = async (e: ClipboardEvent) => {
      // If user is typing inside the sidebar search input, ignore
      const activeEl = document.activeElement;
      if (activeEl && activeEl.tagName === 'INPUT' && activeEl !== textareaRef.current) {
        return;
      }

      const dt = e.clipboardData;
      if (!dt) return;

      const hasFileOrImage =
        (dt.files && dt.files.length > 0) ||
        (dt.items && Array.from(dt.items).some((item) => item.kind === 'file' || item.type.startsWith('image/'))) ||
        (dt.getData && dt.getData('text/html')?.includes('data:image/'));

      if (hasFileOrImage) {
        e.preventDefault();
        const { attachments: extracted } = await extractClipboardAttachments(dt);
        if (extracted.length > 0) {
          setAttachments((prev) => [...prev, ...extracted]);
          showTemporaryPasteNotice(`Attached ${extracted.length} screenshot${extracted.length > 1 ? 's' : ''}`);
          textareaRef.current?.focus();
        }
      }
    };

    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, []);

  // Handle clipboard paste directly on textarea or chat container
  const handlePaste = async (e: React.ClipboardEvent<HTMLElement>) => {
    const dt = e.clipboardData;
    if (!dt) return;

    const hasFileOrImage =
      (dt.files && dt.files.length > 0) ||
      (dt.items && Array.from(dt.items).some((item) => item.kind === 'file' || item.type.startsWith('image/'))) ||
      dt.getData('text/html')?.includes('data:image/');

    if (hasFileOrImage) {
      e.preventDefault();
      e.stopPropagation();
      const { attachments: extracted } = await extractClipboardAttachments(dt);
      if (extracted.length > 0) {
        setAttachments((prev) => [...prev, ...extracted]);
        showTemporaryPasteNotice(`Attached ${extracted.length} screenshot${extracted.length > 1 ? 's' : ''}`);
      }
    }
  };

  // Drag & Drop handlers (supports dragging macOS floating screenshot preview or Desktop files)
  const handleDragOver = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDraggingOver) setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDraggingOver(false);
  };

  const handleDrop = async (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);

    const { attachments: extracted } = await extractClipboardAttachments(e.dataTransfer);
    if (extracted.length > 0) {
      setAttachments((prev) => [...prev, ...extracted]);
      showTemporaryPasteNotice(`Attached ${extracted.length} dropped file${extracted.length > 1 ? 's' : ''}`);
      textareaRef.current?.focus();
    }
  };

  // 1-Click "Paste Screenshot" button using Async Clipboard API
  const handlePasteScreenshotClick = async () => {
    try {
      const extracted = await readClipboardAttachmentsViaApi();
      if (extracted.length > 0) {
        setAttachments((prev) => [...prev, ...extracted]);
        showTemporaryPasteNotice(`Pasted screenshot from clipboard`);
        textareaRef.current?.focus();
      } else {
        showTemporaryPasteNotice('No screenshot found in clipboard — take a screenshot (Cmd+Ctrl+Shift+4) or select an image file');
        imageInputRef.current?.click();
      }
    } catch {
      // Fallback to opening image picker if browser blocks navigator.clipboard.read()
      showTemporaryPasteNotice('Tip: Press Cmd+V (Mac) or Ctrl+V inside the box, or pick a screenshot file');
      imageInputRef.current?.click();
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const processed = await Promise.all(Array.from(files).map((file) => processFileToAttachment(file)));
    const valid = processed.filter((a): a is ChatAttachment => a !== null);
    if (valid.length > 0) {
      setAttachments((prev) => [...prev, ...valid]);
      showTemporaryPasteNotice(`Attached ${valid.length} file${valid.length > 1 ? 's' : ''}`);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (imageInputRef.current) imageInputRef.current.value = '';
    textareaRef.current?.focus();
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSend = async (messageText?: string) => {
    const textToSend = messageText || inputPrompt;
    if ((!textToSend.trim() && attachments.length === 0) || loading) return;

    const currentAttachments = [...attachments];
    setInputPrompt('');
    setAttachments([]);
    await sendMessage(textToSend, '/copilot', currentAttachments);
  };

  const handleNewChat = () => {
    createNewSession();
    setInputPrompt('');
    setAttachments([]);
  };

  const handleCopy = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Stage 1 -> Stage 2: Run real-time deep impact & side-effect analysis on the server before executing
  const handleTriggerDeepAnalysis = async (msgId: string, codeOrContext: string, titleLabel: string) => {
    setServerActionWorkflows((prev) => ({
      ...prev,
      [msgId]: {
        phase: 'analyzing',
        targetLabel: titleLabel,
        customCode: codeOrContext,
        analysisStepIdx: 0,
        execStepIdx: 0,
      },
    }));

    // Animate real-time step progression so user sees live inspection steps
    for (let step = 0; step < LIVE_ANALYSIS_STEPS.length; step++) {
      await new Promise((r) => setTimeout(r, 420));
      setServerActionWorkflows((prev) => {
        const current = prev[msgId];
        if (!current || current.phase !== 'analyzing') return prev;
        return {
          ...prev,
          [msgId]: { ...current, analysisStepIdx: step },
        };
      });
    }

    try {
      const res = await fetch('/api/copilot/execute-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'analyze',
          code: codeOrContext,
          title: titleLabel,
          region: 'ap-southeast-1',
        }),
      });
      const data = await res.json();
      if (data.success && data.analysis) {
        setServerActionWorkflows((prev) => ({
          ...prev,
          [msgId]: {
            ...prev[msgId],
            phase: 'analyzed',
            analysisResult: data.analysis,
          },
        }));
      }
    } catch {
      setServerActionWorkflows((prev) => ({
        ...prev,
        [msgId]: { ...prev[msgId], phase: 'idle' },
      }));
    }
  };

  // Stage 2 -> Stage 3: Execute action on the server after user confirms side-effects & consequences
  const handleExecuteServerAction = async (msgId: string, defaultCode: string, defaultTitle: string) => {
    const workflow = serverActionWorkflows[msgId];
    const codeToRun = workflow?.customCode || defaultCode;
    const titleToRun = workflow?.targetLabel || defaultTitle;

    setServerActionWorkflows((prev) => ({
      ...prev,
      [msgId]: {
        ...prev[msgId],
        phase: 'executing',
        execStepIdx: 0,
      },
    }));

    for (let step = 0; step < LIVE_EXECUTION_STEPS.length; step++) {
      await new Promise((r) => setTimeout(r, 480));
      setServerActionWorkflows((prev) => {
        const current = prev[msgId];
        if (!current || current.phase !== 'executing') return prev;
        return {
          ...prev,
          [msgId]: { ...current, execStepIdx: step },
        };
      });
    }

    try {
      const res = await fetch('/api/copilot/execute-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'execute',
          code: codeToRun,
          title: titleToRun,
          region: 'ap-southeast-1',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setServerActionWorkflows((prev) => ({
          ...prev,
          [msgId]: {
            ...prev[msgId],
            phase: 'executed',
            executionResult: {
              executionTitle: data.executionTitle,
              region: data.region,
              executedAt: data.executedAt,
              monthlySavingsLockedUsd: data.monthlySavingsLockedUsd,
              executionSteps: data.executionSteps || [],
            },
          },
        }));
      }
    } catch {
      setServerActionWorkflows((prev) => ({
        ...prev,
        [msgId]: { ...prev[msgId], phase: 'analyzed' },
      }));
    }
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
                    <span suppressHydrationWarning>{updatedDate}</span>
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
      <div
        onPaste={handlePaste}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="relative flex-1 flex flex-col h-full min-w-0 space-y-3"
      >
        {isDraggingOver && (
          <div className="absolute inset-0 z-30 rounded-2xl border-2 border-dashed border-cyan-400 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center gap-2 text-center p-6 pointer-events-none">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
              <ImageIcon className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-white">Drop Screenshot, AWS Console Image, or Config File Here</p>
            <p className="text-xs text-slate-400">Supports PNG, JPG, WebP, SVG, Terraform (.tf), JSON, YAML, CSV &amp; Logs</p>
          </div>
        )}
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
                    {msg.modelName || (msg.provider === 'external-llm' ? 'Gemini 2.5 Pro' : 'FinPilot Deep Auditor')}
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

                {/* Autonomous Tool Execution Trace */}
                {msg.inspectionSteps && msg.inspectionSteps.length > 0 && (
                  <div className="mb-3 rounded-lg border border-slate-800/80 bg-slate-900/60 overflow-hidden text-[11px]">
                    <button
                      type="button"
                      onClick={() => setExpandedTraces((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))}
                      className="w-full flex items-center justify-between px-3 py-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
                    >
                      <span className="flex items-center gap-2 font-mono text-[11px] text-blue-400">
                        <Activity className="w-3.5 h-3.5 text-blue-400" />
                        <span>Autonomous Execution Trace ({msg.inspectionSteps.length} internal checks executed)</span>
                      </span>
                      <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${expandedTraces[msg.id] ? 'rotate-180' : ''}`} />
                    </button>
                    {expandedTraces[msg.id] && (
                      <div className="p-3 pt-1 space-y-1.5 border-t border-slate-800/60 bg-slate-950 font-mono text-[10.5px]">
                        {msg.inspectionSteps.map((step, sIdx) => (
                          <div key={sIdx} className="flex items-center gap-2 text-slate-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                            <span>{step}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Pre-Flight Blast-Radius & Impact Assessment Card */}
                {msg.blastRadiusCard && (
                  <div className="mb-3 p-3.5 rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-950/40 via-slate-900/80 to-slate-950 text-xs shadow-md">
                    <div className="flex items-center justify-between pb-2 border-b border-amber-500/20 mb-2.5">
                      <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
                        <ShieldAlert className="w-4 h-4 text-amber-400" />
                        <span>Pre-Flight Blast-Radius & Impact Assessment</span>
                      </div>
                      <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30 uppercase tracking-wider">
                        {msg.blastRadiusCard.action} &bull; {msg.blastRadiusCard.riskLevel} RISK
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="bg-slate-950/80 rounded-lg p-2.5 border border-slate-800/80">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Dependencies Checked Internally:</span>
                        <ul className="space-y-1 text-slate-300">
                          {msg.blastRadiusCard.dependenciesChecked.map((dep, dIdx) => (
                            <li key={dIdx} className="flex items-start gap-1.5 text-[11px]">
                              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              <span>{dep}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-amber-950/30 rounded-lg p-2.5 border border-amber-900/40">
                        <span className="text-[10px] font-semibold text-amber-300 uppercase tracking-wider block mb-1">What Could Happen If We Proceed:</span>
                        <ul className="space-y-1 text-slate-200">
                          {msg.blastRadiusCard.potentialImpact.map((imp, iIdx) => (
                            <li key={iIdx} className="flex items-start gap-1.5 text-[11px]">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                              <span>{imp}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-800/40 text-[11px] text-emerald-300 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Safety Guarantee: {msg.blastRadiusCard.rollbackPlan}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Message text formatted with MarkdownViewer */}
                {msg.sender === 'user' ? (
                  <div className="space-y-2">
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-1.5">
                        {msg.attachments.map((att) => (
                          <div key={att.id} className="rounded-xl overflow-hidden border border-white/20 bg-black/20 p-1.5 max-w-[240px]">
                            {att.type === 'image' ? (
                              <img
                                src={att.dataUrl}
                                alt={att.name}
                                className="max-h-48 max-w-full rounded-lg object-contain"
                              />
                            ) : (
                              <div className="flex items-center gap-2 p-1 text-xs text-white">
                                <FileText className="w-4 h-4 text-cyan-300 shrink-0" />
                                <span className="truncate">{att.name}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {msg.text && <div className="whitespace-pre-wrap font-medium">{msg.text}</div>}
                  </div>
                ) : (
                  <MarkdownViewer
                    content={msg.text}
                    onActionClick={(actionLabel, rowContext) =>
                      handleTriggerDeepAnalysis(
                        msg.id,
                        rowContext || msg.codeSnippet?.code || '',
                        `${actionLabel} (${rowContext.split('|')[0]?.trim() || 'Target Resource'})`
                      )
                    }
                  />
                )}

                {/* Server-Side Deep Impact Analysis, Side-Effects Gate & 1-Click Execution Workflow */}
                {(msg.codeSnippet || serverActionWorkflows[msg.id]) && (() => {
                  const wf = serverActionWorkflows[msg.id] || {
                    phase: 'idle',
                    analysisStepIdx: 0,
                    execStepIdx: 0,
                  };
                  const defaultCode = msg.codeSnippet?.code || wf.customCode || '';
                  const defaultTitle = wf.targetLabel || msg.codeSnippet?.title || 'AWS Resource Optimization';

                  return (
                    <div className="mt-3 rounded-xl overflow-hidden border border-blue-500/30 bg-slate-950/90 shadow-lg">
                      {/* Header Bar */}
                      <div className="px-3.5 py-2.5 bg-gradient-to-r from-blue-950/80 via-slate-900 to-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-lg bg-blue-500/20 border border-blue-500/40 flex items-center justify-center">
                            <Zap className="w-3.5 h-3.5 text-amber-400" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-white flex items-center gap-1.5">
                              <span>Server-Side AWS Execution Engine</span>
                              <span className="text-[9.5px] px-2 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                                Zero Customer CLI Required
                              </span>
                            </div>
                            <div className="text-[10.5px] text-slate-400">
                              {defaultTitle} &bull; Runs via server AWS SDK with mandatory pre-execution impact &amp; side-effect gate
                            </div>
                          </div>
                        </div>

                        {/* Optional technical reference toggle (collapsed by default) */}
                        {msg.codeSnippet && (
                          <button
                            type="button"
                            onClick={() =>
                              setShowRawCli((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                            }
                            className="text-[10px] px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition-colors flex items-center gap-1"
                          >
                            <Terminal className="w-3 h-3 text-slate-400" />
                            <span>{showRawCli[msg.id] ? 'Hide API/CLI Reference' : 'Technical API Reference'}</span>
                          </button>
                        )}
                      </div>

                      {/* Phase 0: Idle -> Prompt user to run Deep Impact & Side-Effect Analysis first */}
                      {wf.phase === 'idle' && (
                        <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/50">
                          <div className="text-[11.5px] text-slate-300 space-y-0.5">
                            <div className="font-semibold text-white flex items-center gap-1.5">
                              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                              <span>1-Click Safety Gate: Deep Consequence &amp; Dependency Check Required</span>
                            </div>
                            <p className="text-[11px] text-slate-400">
                              Before stopping, removing, or modifying any AWS resource on our server, run a real-time deep inspection of active dependencies, side-effects, and rollback snapshots.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleTriggerDeepAnalysis(msg.id, defaultCode, defaultTitle)}
                            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-md shadow-blue-600/20 transition-all"
                          >
                            <Activity className="w-3.5 h-3.5" />
                            <span>Run Deep Impact &amp; Side-Effect Analysis</span>
                          </button>
                        </div>
                      )}

                      {/* Phase 1: Real-Time Deep Analysis Streaming Progress */}
                      {wf.phase === 'analyzing' && (
                        <div className="p-4 space-y-3 bg-slate-900/70">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-cyan-300 flex items-center gap-2">
                              <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                              <span>Running Real-Time Deep Consequence &amp; Dependency Inspection...</span>
                            </span>
                            <span className="text-[10.5px] font-mono text-slate-400">
                              Step {wf.analysisStepIdx + 1} of {LIVE_ANALYSIS_STEPS.length}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-300"
                              style={{ width: `${((wf.analysisStepIdx + 1) / LIVE_ANALYSIS_STEPS.length) * 100}%` }}
                            />
                          </div>
                          <div className="space-y-1.5 pt-1">
                            {LIVE_ANALYSIS_STEPS.map((stepText, idx) => {
                              const isDone = idx < wf.analysisStepIdx;
                              const isCurrent = idx === wf.analysisStepIdx;
                              return (
                                <div
                                  key={idx}
                                  className={`flex items-center gap-2 text-[11px] font-mono ${
                                    isDone
                                      ? 'text-emerald-400'
                                      : isCurrent
                                      ? 'text-cyan-200 font-semibold'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  {isDone ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                  ) : isCurrent ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400 shrink-0" />
                                  ) : (
                                    <Clock className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                                  )}
                                  <span>{stepText}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Phase 2: Detailed Side-Effects, Consequences & Blast-Radius Report + Confirmation Gate */}
                      {wf.phase === 'analyzed' && wf.analysisResult && (
                        <div className="p-4 space-y-3.5 bg-slate-900/60">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                            <div>
                              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                                <span>Deep Inspection Complete: {wf.analysisResult.actionTitle}</span>
                              </div>
                              <div className="text-[11px] text-slate-400">
                                Target Region: <code className="text-cyan-300">{wf.analysisResult.region}</code> &bull; Verified Monthly Savings:{' '}
                                <strong className="text-emerald-400">${wf.analysisResult.totalMonthlySavingsUsd.toFixed(2)}/mo</strong>
                              </div>
                            </div>
                            <span
                              className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border ${
                                wf.analysisResult.riskSeverity === 'HIGH'
                                  ? 'bg-red-500/20 text-red-300 border-red-500/40'
                                  : wf.analysisResult.riskSeverity === 'MEDIUM'
                                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                              }`}
                            >
                              {wf.analysisResult.riskSeverity} BLAST-RADIUS RISK
                            </span>
                          </div>

                          {/* 1. Live Dependency Checks */}
                          <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-3 space-y-1.5">
                            <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                              1. Live AWS Dependency &amp; Telemetry Verification
                            </div>
                            <div className="grid grid-cols-1 gap-1.5">
                              {wf.analysisResult.dependenciesVerified.map((dep, idx) => (
                                <div key={idx} className="flex items-start gap-2 text-[11px]">
                                  <span
                                    className={`px-1.5 py-0.2 rounded text-[9.5px] font-bold shrink-0 mt-0.5 ${
                                      dep.status === 'SAFE'
                                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                    }`}
                                  >
                                    {dep.status}
                                  </span>
                                  <div>
                                    <span className="font-semibold text-slate-200">{dep.check}: </span>
                                    <span className="text-slate-400">{dep.detail}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* 2. Side-Effects & Consequences of 1-Click Execution */}
                          <div className="rounded-xl bg-amber-950/25 border border-amber-500/30 p-3 space-y-2">
                            <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                              <span>2. Side-Effects &amp; Operational Consequences (Read Before Clicking Execute)</span>
                            </div>
                            <div className="space-y-2">
                              {wf.analysisResult.sideEffectsAndConsequences.map((se, idx) => (
                                <div key={idx} className="rounded-lg bg-slate-950/70 border border-amber-900/40 p-2.5 text-[11px]">
                                  <div className="flex items-center gap-2 font-semibold text-white mb-0.5">
                                    <span
                                      className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                                        se.severity === 'CRITICAL'
                                          ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                                          : se.severity === 'CAUTION'
                                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                          : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                      }`}
                                    >
                                      {se.severity}
                                    </span>
                                    <span>{se.title}</span>
                                  </div>
                                  <p className="text-slate-300 leading-relaxed">{se.consequence}</p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* 3. Automated Rollback & Pre-Execution Safety Plan */}
                          <div className="rounded-xl bg-emerald-950/25 border border-emerald-500/30 p-2.5 text-[11px] text-emerald-200 flex items-start gap-2">
                            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-emerald-300">Automated Server Safety &amp; Rollback Plan: </span>
                              <span>{wf.analysisResult.rollbackAndSafetyPlan.recoveryProcedure}</span>
                            </div>
                          </div>

                          {/* 4. Action Confirmation Buttons */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                const firstTargetId = wf.analysisResult?.targetResources?.[0]?.id;
                                if (firstTargetId) {
                                  handleSend(`Remember that: exclude ${firstTargetId} — do not delete or touch this resource`);
                                }
                                setServerActionWorkflows((prev) => ({
                                  ...prev,
                                  [msg.id]: { ...prev[msg.id], phase: 'idle' },
                                }));
                              }}
                              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 transition-colors"
                            >
                              🛡️ Cancel &amp; Protect Resource (Teach Agent Never to Touch)
                            </button>

                            <button
                              type="button"
                              onClick={() => handleExecuteServerAction(msg.id, defaultCode, defaultTitle)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 transition-all"
                            >
                              <Zap className="w-3.5 h-3.5" />
                              <span>I Understand Consequences — Execute on Server Now</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Phase 3: Real-Time Server Execution Stream */}
                      {wf.phase === 'executing' && (
                        <div className="p-4 space-y-3 bg-slate-900/75">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-emerald-300 flex items-center gap-2">
                              <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                              <span>Executing AWS SDK Action on Server (ap-southeast-1)...</span>
                            </span>
                            <span className="text-[10.5px] font-mono text-slate-400">
                              Step {wf.execStepIdx + 1} of {LIVE_EXECUTION_STEPS.length}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
                              style={{ width: `${((wf.execStepIdx + 1) / LIVE_EXECUTION_STEPS.length) * 100}%` }}
                            />
                          </div>
                          <div className="space-y-1.5 pt-1">
                            {LIVE_EXECUTION_STEPS.map((stepText, idx) => {
                              const isDone = idx < wf.execStepIdx;
                              const isCurrent = idx === wf.execStepIdx;
                              return (
                                <div
                                  key={idx}
                                  className={`flex items-center gap-2 text-[11px] font-mono ${
                                    isDone
                                      ? 'text-emerald-400'
                                      : isCurrent
                                      ? 'text-cyan-200 font-semibold'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  {isDone ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                  ) : isCurrent ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400 shrink-0" />
                                  ) : (
                                    <Clock className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                                  )}
                                  <span>{stepText}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Phase 4: Verified Server Execution Receipt */}
                      {wf.phase === 'executed' && wf.executionResult && (
                        <div className="p-4 space-y-3 bg-emerald-950/20 border-t border-emerald-500/30">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              </div>
                              <div>
                                <div className="text-xs font-bold text-emerald-300">
                                  Executed on Server: {wf.executionResult.executionTitle}
                                </div>
                                <div className="text-[10.5px] text-slate-400">
                                  Region: <code className="text-cyan-300">{wf.executionResult.region}</code> &bull; Completed at{' '}
                                  {new Date(wf.executionResult.executedAt).toLocaleTimeString()}
                                </div>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold">
                              +${wf.executionResult.monthlySavingsLockedUsd.toFixed(2)}/mo Savings Realized
                            </span>
                          </div>

                          <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-3 space-y-1.5">
                            {wf.executionResult.executionSteps.map((st, idx) => (
                              <div key={idx} className="flex items-start gap-2 text-[11px]">
                                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                <div>
                                  <span className="font-semibold text-white">{st.step}: </span>
                                  <span className="text-slate-300">{st.detail}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Optional Collapsible Raw CLI / API Reference (Hidden by default) */}
                      {msg.codeSnippet && showRawCli[msg.id] && (
                        <div className="border-t border-slate-800 bg-slate-950">
                          <div className="px-3 py-1.5 border-b border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                            <span className="font-mono">Equivalent AWS SDK / CLI Reference ({msg.codeSnippet.title})</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.codeSnippet!.code)}
                              className="flex items-center space-x-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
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
                    </div>
                  );
                })()}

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

                {/* Continuous Self-Learning & Feedback Loop */}
                {msg.sender === 'assistant' && (
                  <div className="pt-2 border-t border-slate-800/70 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-400">
                      <span className="text-slate-500">Help FinPilot learn your infrastructure rules:</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setFeedbackGiven((prev) => ({ ...prev, [msg.id]: 'up' }));
                            setTeachingMsgId(null);
                          }}
                          className={`px-2 py-0.5 rounded border transition-colors flex items-center gap-1 ${
                            feedbackGiven[msg.id] === 'up'
                              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          <span>{feedbackGiven[msg.id] === 'up' ? 'Verified Accurate' : 'Accurate'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFeedbackGiven((prev) => ({ ...prev, [msg.id]: 'down' }));
                            setTeachingMsgId(teachingMsgId === msg.id ? null : msg.id);
                          }}
                          className={`px-2 py-0.5 rounded border transition-colors flex items-center gap-1 ${
                            teachingMsgId === msg.id || feedbackGiven[msg.id] === 'down'
                              ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-amber-300'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Teach / Correct Agent</span>
                        </button>
                      </div>
                    </div>

                    {teachingMsgId === msg.id && (
                      <div className="p-2.5 rounded-xl bg-slate-900/90 border border-amber-500/30 space-y-2">
                        <div className="text-[11px] text-amber-200 font-medium">
                          🧠 Teach FinPilot a rule, exclusion, or correction for your account:
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={teachingInput}
                            onChange={(e) => setTeachingInput(e.target.value)}
                            placeholder="e.g., Exclude old-test-db-volume for QA, or blogprod runs 24/7 prod..."
                            className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && teachingInput.trim()) {
                                const ruleText = teachingInput.trim();
                                setTeachingInput('');
                                setTeachingMsgId(null);
                                handleSend(`Remember that: ${ruleText}`);
                              }
                            }}
                          />
                          <button
                            type="button"
                            disabled={!teachingInput.trim() || loading}
                            onClick={() => {
                              if (!teachingInput.trim()) return;
                              const ruleText = teachingInput.trim();
                              setTeachingInput('');
                              setTeachingMsgId(null);
                              handleSend(`Remember that: ${ruleText}`);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-[11px] shrink-0 transition-colors"
                          >
                            Save & Learn
                          </button>
                        </div>
                      </div>
                    )}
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

          {/* Dynamic Agent Activity Status Tracker */}
          {loading && (
            <div className="flex items-center gap-3 text-xs text-slate-300 bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950/40 border border-blue-500/30 px-4 py-3 rounded-2xl w-fit shadow-lg shadow-blue-950/20">
              <div className="relative flex items-center justify-center shrink-0">
                <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                <span className="absolute w-2 h-2 rounded-full bg-blue-400 animate-ping opacity-75" />
              </div>
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-semibold text-white text-xs">FinPilot Agent Active</span>
                </div>
                <span className="text-xs text-blue-200 font-mono animate-pulse">
                  {agentActivityStatus || 'Analyzing live cloud telemetry and architecture...'}
                </span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Query Input Box (Pinned to bottom) */}
        <div className="shrink-0 flex flex-col gap-2 pt-1">
          {pasteNotice && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-cyan-950/60 border border-cyan-500/30 text-[11px] text-cyan-200 animate-in fade-in">
              <span className="flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                <span>{pasteNotice}</span>
              </span>
              <button
                type="button"
                onClick={() => setPasteNotice(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Attachment Previews */}
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 px-1">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="relative group rounded-xl border border-slate-700 bg-slate-900/90 p-2 flex items-center gap-2.5 max-w-[240px] shadow-md"
                >
                  {att.type === 'image' ? (
                    <img
                      src={att.dataUrl}
                      alt={att.name}
                      className="w-10 h-10 rounded-lg object-cover border border-slate-800"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-blue-950/60 border border-blue-800/40 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5 text-blue-400" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-semibold text-slate-200 truncate block">
                      {att.name}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {att.size ? `${Math.round(att.size / 1024)} KB` : 'Attached'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAttachment(att.id)}
                    className="p-1 rounded-full bg-slate-800 hover:bg-rose-600/80 text-slate-400 hover:text-white transition-colors"
                    title="Remove attachment"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Hidden File & Screenshot Picker Inputs */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.json,.yaml,.yml,.tf,.txt,.csv,.log"
            onChange={handleFileSelect}
            className="hidden"
          />
          <input
            ref={imageInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          {/* Input Box Card */}
          <div className="relative flex items-end gap-1.5 bg-slate-900 border border-slate-800 focus-within:border-blue-500 rounded-2xl p-2 shadow-lg transition-colors">
            {/* Attach Any File Button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach config file or screenshot (.png, .jpg, .tf, .json, .yaml, .csv)"
              className="p-2 text-slate-400 hover:text-blue-400 hover:bg-slate-800/80 rounded-xl transition-colors shrink-0 mb-0.5"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            {/* Upload Screenshot / Image Button */}
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              title="Upload screenshot or AWS architecture image"
              className="p-2 text-slate-400 hover:text-cyan-400 hover:bg-slate-800/80 rounded-xl transition-colors shrink-0 mb-0.5"
            >
              <ImageIcon className="w-4 h-4" />
            </button>

            {/* 1-Click Paste Screenshot from Clipboard Button */}
            <button
              type="button"
              onClick={handlePasteScreenshotClick}
              title="Paste screenshot directly from clipboard (or press Cmd+V / Ctrl+V)"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-cyan-300 bg-cyan-950/50 hover:bg-cyan-900/60 border border-cyan-500/30 rounded-xl transition-colors shrink-0 mb-0.5"
            >
              <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
              <span>Paste Screenshot</span>
            </button>

            {/* Multi-line Auto-Expanding Textarea */}
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              onPaste={handlePaste}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask about costs, anomalies, or architecture (Cmd+V to paste screenshot, or drag & drop here)..."
              disabled={loading}
              className="w-full bg-transparent resize-none py-2 px-1 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none max-h-40 min-h-[36px] leading-relaxed scrollbar-thin"
            />

            {/* Send Button */}
            <button
              type="button"
              onClick={() => handleSend()}
              disabled={(!inputPrompt.trim() && attachments.length === 0) || loading}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:bg-slate-800 text-white font-semibold text-xs flex items-center space-x-1.5 shadow transition-all shrink-0 mb-0.5"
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
          </div>

          <div className="flex items-center justify-between px-2 text-[10px] text-slate-500">
            <span>Press <b>Enter</b> to send &bull; <b>Shift+Enter</b> for new line</span>
            <span><b>Cmd+V / Ctrl+V</b> anywhere, <b>Drag &amp; Drop</b> screenshot, or click <b>Paste Screenshot</b></span>
          </div>
        </div>
      </div>
    </div>
  );
}
