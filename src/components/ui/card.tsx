import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-[var(--radius-card)] border border-line bg-paper p-6 shadow-[var(--shadow-soft)] sm:p-7", className)}
      {...props}
    />
  );
}

/** Small uppercase label used above headings and inside cards. */
export function Eyebrow({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("text-xs font-semibold uppercase tracking-[0.14em] text-terracotta-700", className)} {...props} />;
}
