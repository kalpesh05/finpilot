"use client";

import React from "react";
import { useToast, ToastItem } from "@/lib/toast-context";
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

const toastIcons = {
  success: <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />,
  error: <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" />,
  warning: <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />,
  info: <Info className="h-5 w-5 text-blue-400 shrink-0" />,
};

const toastStyles = {
  success: "border-emerald-500/30 bg-slate-900/95 text-emerald-100",
  error: "border-rose-500/30 bg-slate-900/95 text-rose-100",
  warning: "border-amber-500/30 bg-slate-900/95 text-amber-100",
  info: "border-blue-500/30 bg-slate-900/95 text-blue-100",
};

export function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Notifications"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} onClose={() => removeToast(t.id)} />
      ))}
    </div>
  );
}

function ToastCard({ toast, onClose }: { toast: ToastItem; onClose: () => void }) {
  return (
    <div
      role="alert"
      className={cn(
        "pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-xl shadow-black/40 backdrop-blur-md transition-all duration-200 animate-in fade-in slide-in-from-bottom-2",
        toastStyles[toast.type]
      )}
    >
      <div className="pt-0.5">{toastIcons[toast.type]}</div>
      <div className="flex-1 space-y-0.5 min-w-0">
        {toast.title && (
          <p className="text-xs font-semibold text-white tracking-wide">{toast.title}</p>
        )}
        <p className="text-xs text-slate-300 leading-relaxed break-words">{toast.message}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="text-slate-400 hover:text-white p-0.5 rounded transition-colors shrink-0"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
