import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Spinner plus message, used while data or AI results load. */
export function LoadingState({ message = "Loading…", className }: { message?: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("flex items-center gap-3 text-muted", className)}>
      <span className="size-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" aria-hidden />
      <span>{message}</span>
    </div>
  );
}

/** Error panel with an optional retry action. */
export function ErrorState({
  title = "Something went wrong",
  message,
  action,
}: {
  title?: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div role="alert" className="rounded-card border border-danger-600/20 bg-danger-50 p-5 text-danger-600">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm">{message}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/** Informational note, e.g. disclaimers. */
export function Notice({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-card border border-brand-200 bg-brand-50 p-4 text-sm text-navy-800", className)}>
      {children}
    </div>
  );
}
