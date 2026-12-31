import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Spinner plus message, used while data or AI results load. */
export function LoadingState({ message = "Loading…", className }: { message?: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("flex items-center gap-3 py-6 text-muted", className)}>
      <span className="size-5 animate-spin rounded-full border-2 border-beige border-t-terracotta" aria-hidden />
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
    <div role="alert" className="rounded-[var(--radius-card)] border border-danger/20 bg-danger-50 p-6 text-danger">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm">{message}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/** Quiet informational note, e.g. disclaimers. */
export function Notice({
  children,
  className,
  tone = "neutral",
}: {
  children: ReactNode;
  className?: string;
  tone?: "neutral" | "sage" | "gold" | "terracotta";
}) {
  const tones = {
    neutral: "border-line bg-sand/70 text-espresso-700",
    sage: "border-sage/30 bg-sage-100 text-sage-700",
    gold: "border-gold/30 bg-gold-100 text-gold-700",
    terracotta: "border-terracotta-100 bg-terracotta-50 text-terracotta-700",
  };
  return <div className={cn("rounded-[var(--radius-control)] border p-4 text-sm leading-relaxed", tones[tone], className)}>{children}</div>;
}
