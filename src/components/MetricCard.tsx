import React from "react";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import DataProvenanceBadge, { DataSourceOrigin } from "./DataProvenanceBadge";

export type MetricColorVariant = "blue" | "emerald" | "rose" | "amber" | "indigo" | "purple" | "slate";

export interface MetricCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ReactNode;
  colorVariant?: MetricColorVariant;
  trend?: {
    value: string | number;
    direction?: "up" | "down" | "neutral";
    isPositive?: boolean; // If true, up is good (green), down is bad (rose). For cost, down is usually good.
    label?: string;
  };
  dataOrigin?: DataSourceOrigin;
  dataOriginLabel?: string;
  className?: string;
  onClick?: () => void;
}

const colorStyles: Record<MetricColorVariant, { iconBg: string; iconColor: string; borderFocus: string; accentBar: string }> = {
  blue: {
    iconBg: "bg-blue-500/10 border-blue-500/20",
    iconColor: "text-blue-400",
    borderFocus: "hover:border-blue-500/30",
    accentBar: "bg-blue-500",
  },
  emerald: {
    iconBg: "bg-emerald-500/10 border-emerald-500/20",
    iconColor: "text-emerald-400",
    borderFocus: "hover:border-emerald-500/30",
    accentBar: "bg-emerald-500",
  },
  rose: {
    iconBg: "bg-rose-500/10 border-rose-500/20",
    iconColor: "text-rose-400",
    borderFocus: "hover:border-rose-500/30",
    accentBar: "bg-rose-500",
  },
  amber: {
    iconBg: "bg-amber-500/10 border-amber-500/20",
    iconColor: "text-amber-400",
    borderFocus: "hover:border-amber-500/30",
    accentBar: "bg-amber-500",
  },
  indigo: {
    iconBg: "bg-indigo-500/10 border-indigo-500/20",
    iconColor: "text-indigo-400",
    borderFocus: "hover:border-indigo-500/30",
    accentBar: "bg-indigo-500",
  },
  purple: {
    iconBg: "bg-purple-500/10 border-purple-500/20",
    iconColor: "text-purple-400",
    borderFocus: "hover:border-purple-500/30",
    accentBar: "bg-purple-500",
  },
  slate: {
    iconBg: "bg-slate-800/60 border-slate-700/50",
    iconColor: "text-slate-400",
    borderFocus: "hover:border-slate-600/40",
    accentBar: "bg-slate-500",
  },
};

export function MetricCard({
  label,
  value,
  subtext,
  icon,
  colorVariant = "blue",
  trend,
  dataOrigin,
  dataOriginLabel,
  className,
  onClick,
}: MetricCardProps) {
  const styles = colorStyles[colorVariant] || colorStyles.blue;
  const isClickable = typeof onClick === "function";

  return (
    <div
      onClick={onClick}
      className={cn(
        "relative overflow-hidden rounded-2xl bg-slate-900/80 border border-slate-800/80 p-4 sm:p-5 backdrop-blur-sm transition-all duration-200",
        styles.borderFocus,
        isClickable && "cursor-pointer hover:bg-slate-800/60 hover:shadow-lg hover:shadow-black/20",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase truncate">
            {label}
          </span>
          {dataOrigin && (
            <DataProvenanceBadge origin={dataOrigin} sourceLabel={dataOriginLabel} size="sm" />
          )}
        </div>
        {icon && (
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
              styles.iconBg,
              styles.iconColor
            )}
          >
            {icon}
          </div>
        )}
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-white tabular-nums break-words">
          {value}
        </span>
      </div>

      {(trend || subtext) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          {trend && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium tabular-nums",
                trend.direction === "up"
                  ? trend.isPositive
                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                    : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                  : trend.direction === "down"
                  ? trend.isPositive
                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                    : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                  : "bg-slate-800 text-slate-400 border border-slate-700"
              )}
            >
              {trend.direction === "up" ? (
                <TrendingUp className="h-3 w-3" />
              ) : trend.direction === "down" ? (
                <TrendingDown className="h-3 w-3" />
              ) : (
                <Minus className="h-3 w-3" />
              )}
              <span>{trend.value}</span>
              {trend.label && <span className="text-slate-500 font-normal">({trend.label})</span>}
            </span>
          )}

          {subtext && (
            <span className="text-slate-400 text-xs truncate">
              {subtext}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
