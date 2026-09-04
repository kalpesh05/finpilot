import React from "react";
import { cn } from "@/lib/utils";

export type StatusType =
  | "critical"
  | "high"
  | "medium"
  | "low"
  | "info"
  | "active"
  | "connected"
  | "demo"
  | "disconnected"
  | "pending"
  | "error"
  | "success"
  | "warning"
  | "danger"
  | "open"
  | "resolved"
  | "investigating"
  | "enterprise"
  | "business"
  | "developer"
  | "basic"
  | string;

export interface StatusBadgeProps {
  status: StatusType;
  label?: string;
  size?: "sm" | "md";
  dot?: boolean;
  className?: string;
}

interface BadgeConfig {
  bg: string;
  text: string;
  border: string;
  dotColor: string;
  defaultLabel: string;
}

const statusConfigMap: Record<string, BadgeConfig> = {
  // Severity / Priority
  critical: {
    bg: "bg-rose-500/10",
    text: "text-rose-400",
    border: "border-rose-500/30",
    dotColor: "bg-rose-400",
    defaultLabel: "Critical",
  },
  high: {
    bg: "bg-amber-500/10",
    text: "text-amber-400",
    border: "border-amber-500/30",
    dotColor: "bg-amber-400",
    defaultLabel: "High",
  },
  medium: {
    bg: "bg-yellow-500/10",
    text: "text-yellow-400",
    border: "border-yellow-500/30",
    dotColor: "bg-yellow-400",
    defaultLabel: "Medium",
  },
  low: {
    bg: "bg-blue-500/10",
    text: "text-blue-400",
    border: "border-blue-500/30",
    dotColor: "bg-blue-400",
    defaultLabel: "Low",
  },
  info: {
    bg: "bg-indigo-500/10",
    text: "text-indigo-400",
    border: "border-indigo-500/30",
    dotColor: "bg-indigo-400",
    defaultLabel: "Info",
  },

  // Connection
  active: {
    bg: "bg-emerald-500/10",
    text: "text-emerald-400",
    border: "border-emerald-500/30",
    dotColor: "bg-emerald-400",
    defaultLabel: "Active",
  },
  connected: {
    bg: "bg-emerald-500/10",
    text: "text-emerald-400",
    border: "border-emerald-500/30",
    dotColor: "bg-emerald-400",
    defaultLabel: "Connected",
  },
  demo: {
    bg: "bg-amber-500/10",
    text: "text-amber-400",
    border: "border-amber-500/30",
    dotColor: "bg-amber-400",
    defaultLabel: "Demo Mode",
  },
  disconnected: {
    bg: "bg-slate-800",
    text: "text-slate-400",
    border: "border-slate-700",
    dotColor: "bg-slate-500",
    defaultLabel: "Disconnected",
  },
  pending: {
    bg: "bg-sky-500/10",
    text: "text-sky-400",
    border: "border-sky-500/30",
    dotColor: "bg-sky-400",
    defaultLabel: "Pending",
  },

  // State
  open: {
    bg: "bg-rose-500/10",
    text: "text-rose-400",
    border: "border-rose-500/30",
    dotColor: "bg-rose-400",
    defaultLabel: "Open",
  },
  investigating: {
    bg: "bg-amber-500/10",
    text: "text-amber-400",
    border: "border-amber-500/30",
    dotColor: "bg-amber-400",
    defaultLabel: "Investigating",
  },
  resolved: {
    bg: "bg-emerald-500/10",
    text: "text-emerald-400",
    border: "border-emerald-500/30",
    dotColor: "bg-emerald-400",
    defaultLabel: "Resolved",
  },

  // Support Tier
  enterprise: {
    bg: "bg-purple-500/10",
    text: "text-purple-400",
    border: "border-purple-500/30",
    dotColor: "bg-purple-400",
    defaultLabel: "Enterprise",
  },
  business: {
    bg: "bg-blue-500/10",
    text: "text-blue-400",
    border: "border-blue-500/30",
    dotColor: "bg-blue-400",
    defaultLabel: "Business Support",
  },
  developer: {
    bg: "bg-amber-500/10",
    text: "text-amber-400",
    border: "border-amber-500/30",
    dotColor: "bg-amber-400",
    defaultLabel: "Developer Support",
  },
  basic: {
    bg: "bg-slate-800",
    text: "text-slate-400",
    border: "border-slate-700",
    dotColor: "bg-slate-400",
    defaultLabel: "Basic Support",
  },

  // Fallbacks
  success: {
    bg: "bg-emerald-500/10",
    text: "text-emerald-400",
    border: "border-emerald-500/30",
    dotColor: "bg-emerald-400",
    defaultLabel: "Success",
  },
  warning: {
    bg: "bg-amber-500/10",
    text: "text-amber-400",
    border: "border-amber-500/30",
    dotColor: "bg-amber-400",
    defaultLabel: "Warning",
  },
  danger: {
    bg: "bg-rose-500/10",
    text: "text-rose-400",
    border: "border-rose-500/30",
    dotColor: "bg-rose-400",
    defaultLabel: "Danger",
  },
};

const defaultFallbackConfig: BadgeConfig = {
  bg: "bg-slate-800/80",
  text: "text-slate-300",
  border: "border-slate-700",
  dotColor: "bg-slate-400",
  defaultLabel: "Status",
};

export function StatusBadge({
  status,
  label,
  size = "sm",
  dot = true,
  className,
}: StatusBadgeProps) {
  const normalizedKey = (status || "").toLowerCase().trim();
  const config = statusConfigMap[normalizedKey] || {
    ...defaultFallbackConfig,
    defaultLabel: status || "Unknown",
  };

  const displayText = label || config.defaultLabel;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium uppercase tracking-wider transition-colors",
        config.bg,
        config.text,
        config.border,
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full shrink-0",
            config.dotColor,
            (normalizedKey === "active" || normalizedKey === "critical") && "animate-pulse"
          )}
        />
      )}
      <span>{displayText}</span>
    </span>
  );
}
