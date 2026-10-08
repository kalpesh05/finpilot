'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

export interface BlastRadiusCard {
  targetResourceId: string;
  targetResourceType: string;
  region: string;
  action: 'delete' | 'stop' | 'resize' | 'schedule' | 'update';
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  potentialImpact: string[];
  dependenciesChecked: string[];
  rollbackPlan: string;
  requiresUserConfirmation: boolean;
  confirmationPrompt: string;
}

export interface ChatAttachment {
  id: string;
  type: 'image' | 'file';
  dataUrl: string; // base64 data url or object url
  name: string;
  size?: number; // in bytes
  mimeType?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  attachments?: ChatAttachment[];
  codeSnippet?: {
    language: string;
    title: string;
    code: string;
  };
  suggestions?: string[];
  referencedLinks?: Array<{ label: string; href: string }>;
  provider?: 'external-llm' | 'finpilot-expert';
  verifiedFacts?: Array<{
    label: string;
    value: string;
    sourceApi: string;
  }>;
  loggedToolCalls?: string[];
  inspectionSteps?: string[];
  blastRadiusCard?: BlastRadiusCard;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  route?: string;
  messages: ChatMessage[];
}

interface ChatContextType {
  sessions: ChatSession[];
  activeSessionId: string;
  currentSession: ChatSession;
  messages: ChatMessage[];
  loading: boolean;
  agentActivityStatus: string;
  error: string | null;
  createNewSession: (initialPrompt?: string, routeTitle?: string) => string;
  switchSession: (sessionId: string) => void;
  deleteSession: (sessionId: string) => void;
  clearAllSessions: () => void;
  sendMessage: (promptText: string, currentRoute?: string, attachments?: ChatAttachment[]) => Promise<void>;
  renameSession: (sessionId: string, newTitle: string) => void;
}

const STORAGE_SESSIONS_KEY = 'finpilot_chat_sessions_v1';
const STORAGE_ACTIVE_SESSION_KEY = 'finpilot_active_chat_session_v1';

export function createDefaultWelcomeMessage(routeTitle?: string): ChatMessage {
  const text = routeTitle
    ? `👋 **Hi there!** I see you are on **${routeTitle}**.\n\nAsk me any question about your cloud costs, architecture (like **RDS, ECS, or Kubernetes**), or how to fix issues on this screen in plain English!`
    : `👋 **Welcome to your AI FinOps Copilot!**\n\nI have real-time read access to your connected AWS cost snapshots, detected anomalies, Kubernetes pod economics, and 1-click optimization playbooks.\n\nAsk me anything in plain English, or select a starter prompt below:`;

  return {
    id: `welcome-${Date.now()}`,
    sender: 'assistant',
    text,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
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
  };
}

function createInitialSession(routeTitle?: string): ChatSession {
  const now = new Date().toISOString();
  return {
    id: `session-${Date.now()}`,
    title: 'New Conversation',
    createdAt: now,
    updatedAt: now,
    messages: [createDefaultWelcomeMessage(routeTitle)],
  };
}

function generateSessionTitle(promptText: string): string {
  const cleaned = promptText.replace(/[\n\r]+/g, ' ').trim();
  if (!cleaned) return 'New Conversation';
  if (cleaned.length <= 42) return cleaned;
  return cleaned.slice(0, 40) + '...';
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [sessions, setSessions] = useState<ChatSession[]>(() => [createInitialSession()]);
  const [activeSessionId, setActiveSessionId] = useState<string>(() => sessions[0]?.id || 'default');
  const [loading, setLoading] = useState<boolean>(false);
  const [agentActivityStatus, setAgentActivityStatus] = useState<string>('Analyzing live cloud telemetry and architecture...');
  const [error, setError] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  // Helper to persist sessions state to localStorage
  const persistSessions = useCallback((updatedSessions: ChatSession[], activeId: string) => {
    try {
      localStorage.setItem(STORAGE_SESSIONS_KEY, JSON.stringify(updatedSessions));
      localStorage.setItem(STORAGE_ACTIVE_SESSION_KEY, activeId);
    } catch (e) {
      console.warn('Error saving chat sessions to localStorage:', e);
    }
  }, []);

  // 1. Initial Load: Load from localStorage first, then sync with Cloud Database
  useEffect(() => {
    let localFound = false;
    let initialActive = activeSessionId;

    try {
      const storedSessionsJson = localStorage.getItem(STORAGE_SESSIONS_KEY);
      const storedActiveId = localStorage.getItem(STORAGE_ACTIVE_SESSION_KEY);

      if (storedSessionsJson) {
        const parsed = JSON.parse(storedSessionsJson);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSessions(parsed);
          const activeExists = parsed.some((s: ChatSession) => s.id === storedActiveId);
          initialActive = activeExists && storedActiveId ? storedActiveId : parsed[0].id;
          setActiveSessionId(initialActive);
          localFound = true;
        }
      }
    } catch (e) {
      console.warn('Error reading chat sessions from localStorage:', e);
    } finally {
      setIsHydrated(true);
    }

    // 2. Fetch from Database (covers incognito/private windows, new devices, and multi-user sessions)
    fetch('/api/copilot/sessions')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.sessions && Array.isArray(data.sessions) && data.sessions.length > 0) {
          const dbSessions: ChatSession[] = data.sessions;
          setSessions((prev) => {
            // Merge DB sessions with any local-only sessions
            const sessionMap = new Map<string, ChatSession>();

            // Insert DB sessions first
            for (const s of dbSessions) {
              sessionMap.set(s.id, s);
            }

            // Keep any local-only sessions that haven't synced yet
            for (const s of prev) {
              if (!sessionMap.has(s.id) && s.messages.some((m) => m.sender === 'user')) {
                sessionMap.set(s.id, s);
              }
            }

            const merged = Array.from(sessionMap.values()).sort(
              (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
            );

            const nextActive = merged.some((s) => s.id === initialActive) ? initialActive : merged[0].id;
            setActiveSessionId(nextActive);
            persistSessions(merged, nextActive);
            return merged;
          });
        }
      })
      .catch((err) => {
        console.warn('Could not fetch sessions from DB (using local cache):', err);
      });
  }, [persistSessions]);

  // Sync across tabs via window storage event
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_SESSIONS_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSessions(parsed);
          }
        } catch {}
      } else if (e.key === STORAGE_ACTIVE_SESSION_KEY && e.newValue) {
        setActiveSessionId(e.newValue);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Derive current session
  const currentSession = useMemo(() => {
    return (
      sessions.find((s) => s.id === activeSessionId) ||
      sessions[0] ||
      createInitialSession()
    );
  }, [sessions, activeSessionId]);

  const messages = useMemo(() => {
    return currentSession.messages || [];
  }, [currentSession]);

  // Create a brand new conversation
  const createNewSession = useCallback((initialPrompt?: string, routeTitle?: string): string => {
    const newSession = createInitialSession(routeTitle);
    if (initialPrompt) {
      newSession.title = generateSessionTitle(initialPrompt);
    }

    setSessions((prev) => {
      const updated = [newSession, ...prev];
      persistSessions(updated, newSession.id);
      return updated;
    });

    setActiveSessionId(newSession.id);
    setError(null);

    // Sync new session header to Cloud DB
    fetch('/api/copilot/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: newSession.id,
        title: newSession.title,
        route: routeTitle,
      }),
    }).catch(() => {});

    return newSession.id;
  }, [persistSessions]);

  // Switch to an existing conversation
  const switchSession = useCallback((sessionId: string) => {
    setSessions((prev) => {
      const exists = prev.some((s) => s.id === sessionId);
      if (exists) {
        setActiveSessionId(sessionId);
        try {
          localStorage.setItem(STORAGE_ACTIVE_SESSION_KEY, sessionId);
        } catch {}
      }
      return prev;
    });
    setError(null);
  }, []);

  // Delete a conversation
  const deleteSession = useCallback((sessionId: string) => {
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== sessionId);
      if (filtered.length === 0) {
        const fresh = createInitialSession();
        persistSessions([fresh], fresh.id);
        setActiveSessionId(fresh.id);
        return [fresh];
      }

      const nextActiveId = activeSessionId === sessionId ? filtered[0].id : activeSessionId;
      persistSessions(filtered, nextActiveId);
      setActiveSessionId(nextActiveId);
      return filtered;
    });

    // Delete from Cloud DB
    fetch(`/api/copilot/sessions?id=${sessionId}`, {
      method: 'DELETE',
    }).catch(() => {});
  }, [activeSessionId, persistSessions]);

  // Clear all conversations and start fresh
  const clearAllSessions = useCallback(() => {
    const fresh = createInitialSession();
    setSessions([fresh]);
    setActiveSessionId(fresh.id);
    persistSessions([fresh], fresh.id);
    setError(null);
  }, [persistSessions]);

  // Rename a conversation
  const renameSession = useCallback((sessionId: string, newTitle: string) => {
    if (!newTitle.trim()) return;
    setSessions((prev) => {
      const updated = prev.map((s) => (s.id === sessionId ? { ...s, title: newTitle.trim(), updatedAt: new Date().toISOString() } : s));
      persistSessions(updated, activeSessionId);
      return updated;
    });

    fetch('/api/copilot/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: sessionId, title: newTitle.trim() }),
    }).catch(() => {});
  }, [activeSessionId, persistSessions]);

  // Send a message in the active session
  const sendMessage = useCallback(async (promptText: string, currentRoute?: string, attachments?: ChatAttachment[]) => {
    if ((!promptText.trim() && (!attachments || attachments.length === 0)) || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: promptText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      attachments: attachments && attachments.length > 0 ? attachments : undefined,
    };

    const targetSessionId = activeSessionId;

    // Update local state immediately for snappy zero-latency UI
    setSessions((prev) => {
      const targetSession = prev.find((s) => s.id === targetSessionId) || prev[0];
      if (!targetSession) return prev;

      const fallbackTitle = attachments && attachments.length > 0 ? `Analysis: ${attachments[0].name}` : 'New Conversation';
      const updatedTitle =
        targetSession.title === 'New Conversation' || targetSession.title === 'Conversational Cloud Intelligence'
          ? (promptText.trim() ? generateSessionTitle(promptText) : fallbackTitle)
          : targetSession.title;

      const updatedSession: ChatSession = {
        ...targetSession,
        title: updatedTitle,
        updatedAt: new Date().toISOString(),
        route: currentRoute || targetSession.route,
        messages: [...targetSession.messages, userMsg],
      };

      const updatedList = prev.map((s) => (s.id === targetSession.id ? updatedSession : s));
      persistSessions(updatedList, targetSession.id);
      return updatedList;
    });

    setLoading(true);
    setError(null);

    const statusSteps = [
      '🔍 Connecting to AWS & inspecting live infrastructure...',
      '⚙️ Auditing active EventBridge rules & start/stop schedules...',
      '🛡️ Evaluating dependencies & blast-radius risk impact...',
      '💬 Synthesizing human-language operational intelligence...',
    ];
    let stepIdx = 0;
    setAgentActivityStatus(statusSteps[0]);
    const statusInterval = setInterval(() => {
      stepIdx = (stepIdx + 1) % statusSteps.length;
      setAgentActivityStatus(statusSteps[stepIdx]);
    }, 1100);

    try {
      const existingMsgs = currentSession?.messages || messages;
      const historyContext = existingMsgs
        .slice(-5)
        .map((m: ChatMessage) => ({ sender: m.sender, text: m.text }));

      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: targetSessionId,
          message: promptText.trim() || (attachments && attachments.length > 0 ? `Please analyze the attached ${attachments.map(a => a.name).join(', ')}` : ''),
          route: currentRoute || currentSession?.route || '/copilot',
          history: historyContext,
          attachments: attachments && attachments.length > 0 ? attachments : undefined,
        }),
      });

      const data = await res.json();

      if (data.reply) {
        const assistantMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          sender: 'assistant',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          codeSnippet: data.codeSnippet,
          suggestions: data.suggestions,
          referencedLinks: data.referencedLinks,
          provider: data.provider,
          verifiedFacts: data.verifiedFacts,
          loggedToolCalls: data.loggedToolCalls,
          inspectionSteps: data.inspectionSteps,
          blastRadiusCard: data.blastRadiusCard,
        };

        setSessions((prev) => {
          const targetSession = prev.find((s) => s.id === targetSessionId) || prev[0];
          if (!targetSession) return prev;

          const updatedSession: ChatSession = {
            ...targetSession,
            updatedAt: new Date().toISOString(),
            messages: [...targetSession.messages, assistantMsg],
          };

          const updatedList = prev.map((s) => (s.id === targetSession.id ? updatedSession : s));
          persistSessions(updatedList, targetSession.id);
          return updatedList;
        });
      } else {
        throw new Error(data.error || 'Failed to get a response from Copilot');
      }
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `error-${Date.now()}`,
        sender: 'assistant',
        text: `⚠️ **Error communicating with Copilot:** ${err.message || 'Could not connect to AI Copilot.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setSessions((prev) => {
        const targetSession = prev.find((s) => s.id === targetSessionId) || prev[0];
        if (!targetSession) return prev;

        const updatedSession: ChatSession = {
          ...targetSession,
          updatedAt: new Date().toISOString(),
          messages: [...targetSession.messages, errorMsg],
        };

        const updatedList = prev.map((s) => (s.id === targetSession.id ? updatedSession : s));
        persistSessions(updatedList, targetSession.id);
        return updatedList;
      });
      setError(err.message || 'Connection failed');
    } finally {
      clearInterval(statusInterval);
      setLoading(false);
      setAgentActivityStatus('Analyzing live cloud telemetry and architecture...');
    }
  }, [activeSessionId, currentSession, loading, messages, persistSessions]);

  const value = useMemo(
    () => ({
      sessions,
      activeSessionId,
      currentSession,
      messages,
      loading,
      agentActivityStatus,
      error,
      createNewSession,
      switchSession,
      deleteSession,
      clearAllSessions,
      sendMessage,
      renameSession,
    }),
    [
      sessions,
      activeSessionId,
      currentSession,
      messages,
      loading,
      agentActivityStatus,
      error,
      createNewSession,
      switchSession,
      deleteSession,
      clearAllSessions,
      sendMessage,
      renameSession,
    ]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}
