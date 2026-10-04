'use client';

import React, { useState, useMemo, useEffect } from 'react';
import PlaybookCard, { PlaybookStatus } from './PlaybookCard';
import EmptyState from './EmptyState';
import { Zap, Sliders, Trash2, Cpu, CheckCircle2, Filter, CheckCheck, Clock, EyeOff, ShieldCheck, ShieldAlert } from 'lucide-react';

interface PlaybookListProps {
  initialRecommendations: any[];
}

const STORAGE_KEY = 'finpilot_playbook_statuses';

export default function PlaybookList({ initialRecommendations }: PlaybookListProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [statuses, setStatuses] = useState<Record<string, PlaybookStatus>>({});

  // Load persisted statuses on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setStatuses(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to load playbook statuses from localStorage', e);
    }
  }, []);

  const handleStatusChange = (id: string, newStatus: PlaybookStatus) => {
    setStatuses((prev) => {
      const updated = { ...prev, [id]: newStatus };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error('Failed to save playbook statuses to localStorage', e);
      }
      return updated;
    });
  };

  // Status counts
  const statusCounts = useMemo(() => {
    let open = 0;
    let inProgress = 0;
    let implemented = 0;
    let dismissed = 0;

    for (const r of initialRecommendations) {
      const st = statuses[r.id] || 'open';
      if (st === 'implemented') implemented++;
      else if (st === 'in_progress') inProgress++;
      else if (st === 'dismissed') dismissed++;
      else open++;
    }

    return {
      all: initialRecommendations.length,
      open,
      in_progress: inProgress,
      implemented,
      dismissed,
    };
  }, [initialRecommendations, statuses]);

  // Category counts
  const counts = useMemo(() => {
    return {
      all: initialRecommendations.length,
      high_availability: initialRecommendations.filter((r) => r.category === 'high_availability').length,
      security: initialRecommendations.filter((r) => r.category === 'security').length,
      quick_win: initialRecommendations.filter((r) => r.category === 'quick_win').length,
      rightsizing: initialRecommendations.filter((r) => r.category === 'rightsizing').length,
      architecture: initialRecommendations.filter((r) => r.category === 'architecture').length,
      idle: initialRecommendations.filter((r) => r.category === 'idle').length,
      observability: initialRecommendations.filter((r) => r.category === 'observability').length,
    };
  }, [initialRecommendations]);

  const filteredRecommendations = useMemo(() => {
    return initialRecommendations.filter((r) => {
      // Category match
      if (selectedCategory !== 'all' && r.category !== selectedCategory) {
        return false;
      }
      // Status match
      const currentSt = statuses[r.id] || 'open';
      if (selectedStatus === 'all') return true;
      if (selectedStatus === 'active') return currentSt === 'open' || currentSt === 'in_progress';
      return currentSt === selectedStatus;
    });
  }, [initialRecommendations, selectedCategory, selectedStatus, statuses]);

  const categories = [
    { id: 'all', label: 'All Playbooks', count: counts.all, icon: CheckCircle2 },
    { id: 'high_availability', label: 'High Availability & DR', count: counts.high_availability, icon: ShieldCheck },
    { id: 'security', label: 'Security & Guardrails', count: counts.security, icon: ShieldAlert },
    { id: 'rightsizing', label: 'Compute & Graviton', count: counts.rightsizing, icon: Sliders },
    { id: 'architecture', label: 'Network & Egress', count: counts.architecture, icon: Cpu },
    { id: 'quick_win', label: 'Storage Quick Wins', count: counts.quick_win, icon: Zap },
    { id: 'idle', label: 'Idle Cleanup', count: counts.idle, icon: Trash2 },
    { id: 'observability', label: 'Observability', count: counts.observability, icon: Sliders },
  ].filter(c => c.id === 'all' || c.count > 0);

  const statusOptions = [
    { id: 'all', label: 'All Statuses', count: statusCounts.all },
    { id: 'active', label: 'Active Only', count: statusCounts.open + statusCounts.in_progress },
    { id: 'open', label: 'Open', count: statusCounts.open },
    { id: 'in_progress', label: 'In Progress', count: statusCounts.in_progress },
    { id: 'implemented', label: 'Implemented', count: statusCounts.implemented },
    { id: 'dismissed', label: 'Dismissed', count: statusCounts.dismissed },
  ];

  return (
    <div className="space-y-5">
      {/* Category Filter Chips */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2 pb-1 text-xs">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isActive ? 'bg-blue-500/30 text-white' : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Status Filter Sub-Bar */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs pt-1 border-t border-slate-800/60">
          <span className="text-[11px] font-semibold text-slate-500 mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3 text-slate-500" />
            Filter Status:
          </span>
          {statusOptions.map((opt) => {
            const isSelected = selectedStatus === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setSelectedStatus(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                  isSelected
                    ? 'bg-slate-800 text-white border border-slate-700 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                {opt.label} ({opt.count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Recommendations Cards List */}
      {filteredRecommendations.length === 0 ? (
        <EmptyState
          icon={Zap}
          iconColor="text-emerald-400"
          iconBg="bg-emerald-500/10 border-emerald-500/20"
          title="No Playbooks Match the Filter"
          description="Try selecting a different category or status filter to see recommendations."
          primaryAction={{
            label: 'Reset Filters',
            onClick: () => {
              setSelectedCategory('all');
              setSelectedStatus('all');
            },
          }}
        />
      ) : (
        <div className="space-y-4">
          {filteredRecommendations.map((item) => (
            <PlaybookCard
              key={item.id}
              item={item}
              status={statuses[item.id] || 'open'}
              onStatusChange={handleStatusChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}
