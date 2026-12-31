import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

// Shared look for every text control: soft white, warm border, terracotta focus ring.
const control =
  "w-full min-h-12 rounded-[var(--radius-control)] border border-line-strong/70 bg-paper px-4 py-3 text-espresso shadow-[var(--shadow-inset)] transition-[border-color,box-shadow] duration-200 placeholder:text-taupe-700/70 hover:border-line-strong focus:border-terracotta focus:outline-none focus:ring-4 focus:ring-terracotta-100 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger aria-invalid:ring-danger-50";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-espresso">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-sm font-medium text-danger" id={`${htmlFor}-error`}>
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-32 resize-y leading-relaxed", className)} {...props} />;
}

/** Native select styled like the other controls, with a custom chevron. */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select className={cn(control, "cursor-pointer appearance-none pr-11", className)} {...props} />
      <svg
        viewBox="0 0 16 16"
        aria-hidden
        className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 fill-none stroke-taupe-700"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 6l4 4 4-4" />
      </svg>
    </div>
  );
}

/** Class string for controls built by hand (e.g. inside third-party markup). */
export const controlClasses = control;
