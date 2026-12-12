import Link from "next/link";

export function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5" aria-label="SkillBridge home">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="9" className={inverse ? "fill-ivory" : "fill-espresso"} />
        <path d="M7 21.5c3-6.5 15-6.5 18 0" fill="none" strokeWidth="2.25" strokeLinecap="round" className="stroke-terracotta" />
        <path
          d="M10.5 21.5v-2.5M16 21.5v-4.5M21.5 21.5v-2.5"
          strokeWidth="1.75"
          strokeLinecap="round"
          className={inverse ? "stroke-espresso" : "stroke-ivory"}
        />
      </svg>
      <span className={`font-display text-[1.7rem] font-semibold leading-none tracking-[0.01em] ${inverse ? "text-ivory" : "text-espresso"}`}>
        SkillBridge
      </span>
    </Link>
  );
}
