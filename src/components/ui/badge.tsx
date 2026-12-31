import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Tone = "terracotta" | "sage" | "gold" | "neutral" | "inverse";

const tones: Record<Tone, string> = {
  terracotta: "bg-terracotta-50 text-terracotta-700 ring-terracotta-100",
  sage: "bg-sage-100 text-sage-700 ring-sage/30",
  gold: "bg-gold-100 text-gold-700 ring-gold/30",
  neutral: "bg-sand text-muted ring-line",
  inverse: "bg-paper/10 text-ivory ring-paper/25",
};

export function Badge({ tone = "terracotta", className, ...props }: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium tracking-[0.01em] ring-1 ring-inset",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
