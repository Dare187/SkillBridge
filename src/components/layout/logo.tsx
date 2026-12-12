import Link from "next/link";

export function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2 font-bold tracking-tight" aria-label="SkillBridge home">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="8" className={inverse ? "fill-white" : "fill-navy-900"} />
        <path
          d="M6 21c3.5-7 16.5-7 20 0"
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="stroke-brand-500"
        />
        <path d="M9 21v-3M16 21v-5M23 21v-3" strokeWidth="2" strokeLinecap="round" className={inverse ? "stroke-navy-900" : "stroke-white"} />
      </svg>
      <span className={inverse ? "text-white" : "text-navy-900"}>
        Skill<span className="text-brand-500">Bridge</span>
      </span>
    </Link>
  );
}
