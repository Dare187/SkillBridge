import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-[var(--radius-control)] border border-line bg-paper px-4 py-3 text-espresso shadow-[inset_0_1px_2px_rgb(64_51_46/0.04)] transition-colors placeholder:text-taupe-700/70 hover:border-line-strong focus:border-terracotta focus:outline-none focus:ring-4 focus:ring-terracotta-100 aria-invalid:border-danger aria-invalid:ring-danger-50";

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
