import React from "react";
import { cn } from "@/lib/utils";
import TabContextGuide from "./TabContextGuide";
import { TabGuideInfo } from "@/lib/tab-guides";
import DataProvenanceBadge, { DataSourceOrigin } from "./DataProvenanceBadge";

export interface PageHeaderProps {
  badge?: string;
  badgeIcon?: React.ReactNode;
  badgeVariant?: "blue" | "emerald" | "amber" | "rose" | "purple" | "indigo" | "slate";
  title: string;
  description?: string | React.ReactNode;
  rightWidget?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  showContextGuide?: boolean;
  customGuide?: TabGuideInfo;
  dataOrigin?: DataSourceOrigin;
  dataOriginLabel?: string;
}

const badgeStyles = {
  blue: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  emerald: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  amber: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  rose: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  purple: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  indigo: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  slate: "bg-slate-800 text-slate-300 border-slate-700",
};

export function PageHeader({
  badge,
  badgeIcon,
  badgeVariant = "blue",
  title,
  description,
  rightWidget,
  children,
  className,
  showContextGuide = true,
  customGuide,
  dataOrigin,
  dataOriginLabel,
}: PageHeaderProps) {
  return (
    <div className={cn("mb-8 space-y-4", className)}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1.5 max-w-3xl min-w-0">
          {(badge || dataOrigin) && (
            <div className="flex flex-wrap items-center gap-2">
              {badge && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium border tracking-wide",
                    badgeStyles[badgeVariant] || badgeStyles.blue
                  )}
                >
                  {badgeIcon && <span className="shrink-0">{badgeIcon}</span>}
                  <span>{badge}</span>
                </span>
              )}

              {dataOrigin && (
                <DataProvenanceBadge origin={dataOrigin} sourceLabel={dataOriginLabel} />
              )}
            </div>
          )}

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {title}
          </h1>

          {description && (
            <div className="text-sm text-slate-400 leading-relaxed">
              {description}
            </div>
          )}
        </div>

        {rightWidget && (
          <div className="flex flex-wrap shrink-0 items-center gap-2 sm:gap-3 pt-1">
            {rightWidget}
          </div>
        )}
      </div>

      {showContextGuide && (
        <TabContextGuide guide={customGuide} />
      )}

      {children && <div className="pt-2">{children}</div>}
    </div>
  );
}
