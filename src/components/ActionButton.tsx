import React from "react";
import { Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type ActionButtonVariant =
  | "primary"
  | "secondary"
  | "emerald"
  | "danger"
  | "ghost"
  | "outline";

export type ActionButtonSize = "sm" | "md" | "lg";

export interface ActionButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ActionButtonVariant;
  size?: ActionButtonSize;
  loading?: boolean;
  success?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  children?: React.ReactNode;
}

const variantStyles: Record<ActionButtonVariant, string> = {
  primary:
    "bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white shadow-sm shadow-indigo-500/20 border border-indigo-500/40 focus-visible:ring-indigo-500",
  emerald:
    "bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white shadow-sm shadow-emerald-500/20 border border-emerald-500/40 focus-visible:ring-emerald-500",
  secondary:
    "bg-slate-800 hover:bg-slate-700 active:bg-slate-900 text-slate-200 border border-slate-700/80 focus-visible:ring-slate-500",
  danger:
    "bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white shadow-sm shadow-rose-500/20 border border-rose-500/40 focus-visible:ring-rose-500",
  ghost:
    "bg-transparent hover:bg-slate-800/80 text-slate-300 hover:text-white border border-transparent focus-visible:ring-slate-500",
  outline:
    "bg-transparent hover:bg-slate-800/60 text-slate-200 border border-slate-700 hover:border-slate-600 focus-visible:ring-slate-500",
};

const sizeStyles: Record<ActionButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-lg",
  md: "h-9 px-4 text-sm gap-2 rounded-xl",
  lg: "h-11 px-5 text-base gap-2.5 rounded-xl",
};

export function ActionButton({
  variant = "primary",
  size = "md",
  loading = false,
  success = false,
  icon,
  iconPosition = "left",
  disabled = false,
  children,
  className,
  ...props
}: ActionButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      {...props}
      disabled={isDisabled}
      aria-busy={loading}
      className={cn(
        "inline-flex items-center justify-center font-medium transition-all duration-150 select-none outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950",
        variantStyles[variant],
        sizeStyles[size],
        isDisabled && "opacity-50 cursor-not-allowed pointer-events-none",
        className
      )}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
      ) : success ? (
        <Check className="h-4 w-4 shrink-0 text-emerald-300" />
      ) : icon && iconPosition === "left" ? (
        <span className="shrink-0">{icon}</span>
      ) : null}

      {children && <span>{children}</span>}

      {!loading && !success && icon && iconPosition === "right" && (
        <span className="shrink-0">{icon}</span>
      )}
    </button>
  );
}
