import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "accent" | "secondary" | "ghost" | "inverse" | "outlineInverse";
type Size = "sm" | "md" | "lg";

// Pill-shaped (echoing the arch), small spaced capitals: the SkillBridge button voice.
const base =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-pill)] font-medium uppercase tracking-[0.14em] transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-[var(--ease-out-soft)] active:translate-y-px focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

const variants: Record<Variant, string> = {
  // Deep espresso: the main action on light surfaces.
  primary: "bg-espresso text-paper shadow-[var(--shadow-soft)] hover:bg-espresso-800 hover:shadow-[var(--shadow-lift)]",
  // Terracotta: a warmer call to action, used sparingly.
  accent: "bg-terracotta text-espresso-900 hover:bg-terracotta-600 hover:text-paper",
  // Outlined on paper: secondary actions.
  secondary: "border border-line-strong bg-paper text-espresso hover:border-taupe-700 hover:bg-sand",
  ghost: "text-espresso-700 hover:bg-beige/60 hover:text-espresso",
  // For dark (espresso) or terracotta backgrounds.
  inverse: "bg-paper text-terracotta-700 hover:bg-ivory",
  // Outlined in light text, for dark or terracotta backgrounds.
  outlineInverse: "border border-paper/80 text-paper hover:bg-paper/10",
};

// Every size keeps a comfortable touch target (40px or more).
const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-[0.7rem]",
  md: "h-11 px-6 text-xs",
  lg: "h-13 px-8 text-[0.8rem]",
};

type StyleProps = { variant?: Variant; size?: Size };

export function buttonClasses({ variant = "primary", size = "md" }: StyleProps = {}) {
  return cn(base, variants[variant], sizes[size]);
}

function Spinner() {
  return <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70" aria-hidden />;
}

export function Button({
  variant,
  size,
  className,
  loading = false,
  children,
  disabled,
  ...props
}: ComponentProps<"button"> & StyleProps & { loading?: boolean }) {
  return (
    <button
      className={cn(buttonClasses({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner /> : null}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & StyleProps) {
  return <Link className={cn(buttonClasses({ variant, size }), className)} {...props} />;
}
