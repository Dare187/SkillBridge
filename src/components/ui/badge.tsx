import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Tone = "brand" | "inverse" | "navy" | "success" | "warning" | "neutral";

const tones: Record<Tone, string> = {
  brand: "bg-brand-50 text-brand-700 ring-brand-200",
  inverse: "bg-white/10 text-brand-100 ring-white/20",
  navy: "bg-navy-900 text-white ring-navy-900",
  success: "bg-success-50 text-success-600 ring-success-600/20",
  warning: "bg-warning-50 text-warning-600 ring-warning-600/20",
  neutral: "bg-navy-50 text-muted ring-line",
};

export function Badge({ tone = "brand", className, ...props }: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
