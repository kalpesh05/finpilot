'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  Zap,
  TrendingDown,
  Layers,
  Network,
  Cpu,
  RefreshCw,
  Sliders,
  Sparkles,
  Bot,
  AlertTriangle,
  FileText,
  Settings,
  Cloud,
  Check,
  ShieldCheck,
  Tag,
  Boxes,
  Bell,
  Trash2,
  DollarSign,
  Globe,
  Terminal,
  X
} from 'lucide-react';
import { useToast } from '@/lib/toast-context';

export interface CommandItem {
  id: string;
  category: 'Navigation' | 'Actions' | 'Tools';
  label: string;
  description: string;
  icon: React.ReactNode;
  shortcut?: string;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function CommandPalette({ isOpen: externalIsOpen, onClose: externalOnClose }: CommandPaletteProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const isControlled = externalIsOpen !== undefined;
  const isOpen = isControlled ? externalIsOpen : internalIsOpen;

  const closePalette = () => {
    if (isControlled && externalOnClose) {
      externalOnClose();
    } else {
      setInternalIsOpen(false);
    }
    setSearch('');
    setSelectedIndex(0);
  };

  const openPalette = () => {
    if (!isControlled) {
      setInternalIsOpen(true);
    }
  };

  // Listen for ⌘K / Ctrl+K and custom event
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          closePalette();
        } else {
          openPalette();
        }
      } else if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        closePalette();
      }
    };

    const handleCustomOpen = () => {
      openPalette();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('finpilot-open-command-palette', handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('finpilot-open-command-palette', handleCustomOpen);
    };
  }, [isOpen, isControlled]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const navigateTo = (path: string) => {
    closePalette();
    router.push(path);
  };

  const executeSync = async () => {
    closePalette();
    toast.info('Syncing AWS data...', 'Sync Started');
    try {
      const res = await fetch('/api/sync', { method: 'POST' });
      if (res.ok) {
        toast.success('AWS telemetry and billing data synced successfully.', 'Sync Complete');
        router.refresh();
      } else {
        toast.error('Sync request failed.', 'Error');
      }
    } catch {
      toast.error('Network error during sync.', 'Error');
    }
  };

  const items: CommandItem[] = [
    // Actions
    {
      id: 'act-sync',
      category: 'Actions',
      label: 'Sync AWS Telemetry & Billing',
      description: 'Trigger immediate Cost Explorer and CloudWatch sync',
      icon: <RefreshCw className="w-4 h-4 text-blue-400" />,
      shortcut: '⌘S',
      action: executeSync,
    },
    {
      id: 'act-copilot',
      category: 'Actions',
      label: 'Ask AI Copilot for Cost Analysis',
      description: 'Launch generative FinOps conversation with context',
      icon: <Bot className="w-4 h-4 text-purple-400" />,
      shortcut: '↵',
      action: () => navigateTo('/copilot'),
    },
    // Navigation - Core
    {
      id: 'nav-dashboard',
      category: 'Navigation',
      label: 'Dashboard Overview',
      description: 'FinOps KPIs, daily cost curve, and top spenders',
      icon: <TrendingDown className="w-4 h-4 text-emerald-400" />,
      action: () => navigateTo('/'),
    },
    {
      id: 'nav-copilot',
      category: 'Navigation',
      label: 'AI FinOps Copilot',
      description: 'Natural language architecture and billing queries',
      icon: <Bot className="w-4 h-4 text-purple-400" />,
      action: () => navigateTo('/copilot'),
    },
    {
      id: 'nav-anomalies',
      category: 'Navigation',
      label: 'Cost Anomaly Hunter',
      description: 'Statistical z-score spend spikes and root cause alerts',
      icon: <AlertTriangle className="w-4 h-4 text-rose-400" />,
      action: () => navigateTo('/anomalies'),
    },
    {
      id: 'nav-devops',
      category: 'Navigation',
      label: 'DevOps Playbooks',
      description: '1-click gp3 upgrades, rightsizing, and cleanup scripts',
      icon: <Zap className="w-4 h-4 text-amber-400" />,
      action: () => navigateTo('/devops'),
    },
    {
      id: 'nav-services',
      category: 'Navigation',
      label: 'AWS Services Spend Catalog',
      description: 'Spend breakdown by EC2, RDS, S3, CloudFront, etc.',
      icon: <Layers className="w-4 h-4 text-blue-400" />,
      action: () => navigateTo('/services'),
    },
    {
      id: 'nav-kubernetes',
      category: 'Navigation',
      label: 'Kubernetes Pod Economics',
      description: 'EKS cluster namespace and pod-level cost allocation',
      icon: <Boxes className="w-4 h-4 text-cyan-400" />,
      action: () => navigateTo('/kubernetes'),
    },
    {
      id: 'nav-savings-plans',
      category: 'Navigation',
      label: 'Savings Plans & RIs Simulator',
      description: 'Commitment optimization and break-even calculator',
      icon: <DollarSign className="w-4 h-4 text-emerald-400" />,
      action: () => navigateTo('/savings-plans'),
    },
    {
      id: 'nav-architecture',
      category: 'Navigation',
      label: 'Architecture Topology & Cost Map',
      description: 'Live 5-tier AWS infrastructure map with node spend',
      icon: <Network className="w-4 h-4 text-indigo-400" />,
      action: () => navigateTo('/architecture'),
    },
    {
      id: 'nav-cicd',
      category: 'Navigation',
      label: 'CI/CD Cost Guard & GitHub Actions',
      description: 'Pre-merge pull request cost diffs and pipeline bots',
      icon: <Terminal className="w-4 h-4 text-slate-400" />,
      action: () => navigateTo('/cicd'),
    },
    {
      id: 'nav-reports',
      category: 'Navigation',
      label: 'Executive Reports & PDF Briefings',
      description: 'White-label audit-ready client summaries and CSV export',
      icon: <FileText className="w-4 h-4 text-emerald-400" />,
      action: () => navigateTo('/reports'),
    },
    {
      id: 'nav-tags',
      category: 'Navigation',
      label: 'Tag Allocation & Governance',
      description: 'Cost allocation tag hygiene and untagged asset auditing',
      icon: <Tag className="w-4 h-4 text-orange-400" />,
      action: () => navigateTo('/tags'),
    },
    {
      id: 'nav-iac',
      category: 'Navigation',
      label: 'IaC Cost Guard & Drift Radar',
      description: 'Terraform plan drift detection and baseline policies',
      icon: <Sliders className="w-4 h-4 text-blue-400" />,
      action: () => navigateTo('/iac'),
    },
    {
      id: 'nav-cleanup',
      category: 'Tools',
      label: 'Cloud Waste Safe-Cleaner',
      description: 'Unattached EBS volumes, unassociated EIPs, idle ELBs',
      icon: <Trash2 className="w-4 h-4 text-rose-400" />,
      action: () => navigateTo('/cleanup'),
    },
    {
      id: 'nav-alerts',
      category: 'Tools',
      label: 'Multi-Channel Alert Gateway',
      description: 'Slack, Discord, PagerDuty, and Teams webhooks',
      icon: <Bell className="w-4 h-4 text-amber-400" />,
      action: () => navigateTo('/alerts'),
    },
    {
      id: 'nav-connect',
      category: 'Navigation',
      label: 'Cloud Connections & IAM Setup',
      description: 'Cross-account STS role and zero-credential connection',
      icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
      action: () => navigateTo('/connect'),
    },
    {
      id: 'nav-settings',
      category: 'Navigation',
      label: 'Platform Settings & Tenants',
      description: 'Team members, white-label branding, and API keys',
      icon: <Settings className="w-4 h-4 text-slate-400" />,
      action: () => navigateTo('/settings'),
    },
  ];

  // Filter items based on search query
  const filtered = items.filter((item) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  // Handle arrow key navigation in list
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (filtered.length || 1));
      scrollIntoView((selectedIndex + 1) % (filtered.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filtered.length) % (filtered.length || 1));
      scrollIntoView((selectedIndex - 1 + filtered.length) % (filtered.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        filtered[selectedIndex].action();
      }
    }
  };

  const scrollIntoView = (idx: number) => {
    if (!listRef.current) return;
    const el = listRef.current.children[idx] as HTMLElement;
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="command-palette-title"
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 sm:pt-28 px-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) closePalette();
      }}
    >
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh] ring-1 ring-slate-700/50">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-800 gap-3">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            id="command-palette-title"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a command, route, or tool... (e.g. EC2, sync, playbooks)"
            className="w-full bg-transparent text-sm text-white placeholder-slate-500 outline-none"
            autoComplete="off"
            spellCheck="false"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="p-1 rounded text-slate-400 hover:text-white"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-800 rounded border border-slate-700">
            ESC
          </span>
        </div>

        {/* Results List */}
        <div ref={listRef} className="overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 space-y-1">
              <Search className="w-6 h-6 mx-auto text-slate-600 mb-2" />
              <p className="font-semibold text-slate-400">No results found for &ldquo;{search}&rdquo;</p>
              <p>Try searching for &ldquo;services&rdquo;, &ldquo;anomalies&rdquo;, or &ldquo;sync&rdquo;</p>
            </div>
          ) : (
            filtered.map((item, index) => {
              const isSelected = index === selectedIndex;
              return (
                <button
                  key={item.id}
                  onClick={item.action}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`w-full text-left flex items-center justify-between p-3 rounded-xl text-xs transition-colors ${
                    isSelected
                      ? 'bg-blue-600/20 text-white border border-blue-500/30'
                      : 'text-slate-300 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <div className="flex items-center space-x-3 truncate">
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        isSelected ? 'bg-blue-500/20 text-blue-300' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div className="truncate">
                      <div className="font-semibold text-white flex items-center space-x-2">
                        <span>{item.label}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-normal">
                          {item.category}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {item.description}
                      </div>
                    </div>
                  </div>

                  {item.shortcut && (
                    <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 shrink-0 ml-3">
                      {item.shortcut}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hint */}
        <div className="px-4 py-2.5 border-t border-slate-800/80 bg-slate-950/60 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center space-x-3">
            <span>
              <kbd className="px-1 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-slate-300">↑</kbd>{' '}
              <kbd className="px-1 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-slate-300">↓</kbd> to navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-slate-300">↵</kbd> to select
            </span>
          </div>
          <span>{filtered.length} commands</span>
        </div>
      </div>
    </div>
  );
}
