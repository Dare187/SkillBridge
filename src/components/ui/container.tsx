import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Centred page width with responsive side padding. `narrow` suits reading and forms. */
export function Container({ className, narrow = false, ...props }: ComponentProps<"div"> & { narrow?: boolean }) {
  return <div className={cn("mx-auto w-full px-5 sm:px-8 lg:px-10", narrow ? "max-w-3xl" : "max-w-6xl", className)} {...props} />;
}

type SectionTone = "ivory" | "sand" | "paper" | "espresso" | "terracotta";

const sectionTones: Record<SectionTone, string> = {
  ivory: "bg-ivory",
  sand: "border-y border-line bg-sand/70",
  paper: "bg-paper",
  espresso: "bg-espresso-900 text-beige",
  terracotta: "bg-terracotta-deep text-paper",
};

/** Full-width band with the standard vertical rhythm. Put a Container inside it. */
export function Section({ className, tone = "ivory", ...props }: ComponentProps<"section"> & { tone?: SectionTone }) {
  return <section className={cn("section-y scroll-mt-20", sectionTones[tone], className)} {...props} />;
}
