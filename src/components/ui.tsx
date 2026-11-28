import { type ReactNode } from "react";
import { cn } from "../lib/utils";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("card p-5", className)}>{children}</div>;
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card p-10 text-center flex flex-col items-center">
      <div className="grid place-items-center w-12 h-12 rounded-full bg-muted text-muted-foreground mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <div className="font-medium">{title}</div>
      {description && (
        <p className="text-sm text-muted-foreground mt-1 max-w-sm">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const statusStyles: Record<string, string> = {
  pending: "badge-muted",
  in_progress: "badge-primary",
  completed: "badge-success",
  failed: "badge-error",
  draft: "badge-muted",
  awaiting_approval: "badge-warning",
  approved: "badge-success",
  rejected: "badge-error",
  executing: "badge-primary",
  requires_intervention: "badge-warning",
  cancelled: "badge-muted",
  active: "badge-success",
  paused: "badge-warning",
  disabled: "badge-muted",
  proposed: "badge-primary",
  accepted: "badge-success",
  possible: "badge-warning",
  confirmed: "badge-success",
  validated: "badge-success",
  new: "badge-primary",
  connected: "badge-success",
  available: "badge-muted",
  disconnected: "badge-error",
  submitted: "badge-warning",
  adopted: "badge-success",
};

export function StatusBadge({ status }: { status: string }) {
  const cls = statusStyles[status] ?? "badge-muted";
  return <span className={cls}>{status.replace(/_/g, " ")}</span>;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  if (!open) return null;
  const width = size === "lg" ? "max-w-2xl" : size === "sm" ? "max-w-md" : "max-w-lg";
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4">
      <div className="absolute inset-0 bg-foreground/40" onClick={onClose} />
      <div className={cn("relative card w-full shadow-xl animate-fade-in", width)}>
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-semibold">{title}</h2>
          <button onClick={onClose} className="btn-ghost btn-sm p-1">✕</button>
        </div>
        <div className="p-4 max-h-[70vh] overflow-y-auto scrollbar-thin">{children}</div>
      </div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "default" | "success" | "warning" | "error";
}) {
  const toneClass =
    tone === "success"
      ? "text-success bg-success/10"
      : tone === "warning"
      ? "text-warning bg-warning/10"
      : tone === "error"
      ? "text-error bg-error/10"
      : "text-primary bg-primary/10";
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div>
          <div className="text-2xl font-semibold mt-1">{value}</div>
        </div>
        <span className={cn("grid place-items-center w-9 h-9 rounded-lg", toneClass)}>
          <Icon className="w-5 h-5" />
        </span>
      </div>
      {hint && <div className="text-xs text-muted-foreground mt-2">{hint}</div>}
    </div>
  );
}
