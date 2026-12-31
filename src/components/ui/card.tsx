import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Tone = "paper" | "sand" | "outline";

const tones: Record<Tone, string> = {
  // Soft white on ivory with a low shadow: the default surface for content.
  paper: "border-line bg-paper shadow-[var(--shadow-soft)]",
  // Quieter, for secondary panels and grouped content.
  sand: "border-line bg-sand/70",
  // Border only, for content that sits inside another card.
  outline: "border-line-strong/70 bg-transparent",
};

/**
 * Content surface. `interactive` adds a gentle lift on hover for cards that are links or buttons.
 * Padding can be overridden with className (e.g. "p-0" for media cards).
 */
export function Card({
  className,
  tone = "paper",
  interactive = false,
  ...props
}: ComponentProps<"div"> & { tone?: Tone; interactive?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-card)] border p-6 sm:p-7",
        tones[tone],
        interactive &&
          "transition-[box-shadow,border-color,transform] duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--shadow-lift)]",
        className,
      )}
      {...props}
    />
  );
}

/** Small uppercase label used above headings and inside cards. */
export function Eyebrow({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("label-caps text-terracotta-700", className)} {...props} />;
}
