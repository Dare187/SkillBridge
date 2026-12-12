import type { ReactNode } from "react";
import { Suspense } from "react";
import { Check } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/card";
import { LoadingState } from "@/components/ui/status";

const promises = [
  "Your skills, careers and roadmap, kept safe",
  "Pick up where you left off on any phone or laptop",
  "Delete everything whenever you want",
];

/** Sign-in and sign-up layout: an arch-framed welcome panel beside a quiet form card. */
export function AuthShell({ eyebrow, title, intro, children }: { eyebrow: string; title: ReactNode; intro: ReactNode; children: ReactNode }) {
  return (
    <Container className="grid items-stretch gap-10 py-10 sm:py-16 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-20">
      <aside className="arch relative hidden overflow-hidden bg-terracotta-deep px-12 pb-14 pt-28 text-paper lg:flex lg:flex-col lg:justify-end">
        {/* Soft concentric arches, a quiet echo of the bridge in the logo. */}
        <svg viewBox="0 0 400 260" aria-hidden className="absolute inset-x-0 top-10 mx-auto w-[85%] opacity-25">
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M${40 + i * 30} 260 V${170 - i * 6} a${160 - i * 30} ${160 - i * 30} 0 0 1 ${320 - i * 60} 0 V260`} fill="none" stroke="currentColor" strokeWidth="1.25" />
          ))}
        </svg>
        <p className="label-caps relative text-paper/80">SkillBridge account</p>
        <p className="relative mt-5 font-display text-[2.6rem] italic leading-[1.08]">&ldquo;What you&rsquo;ve already done is worth keeping.&rdquo;</p>
        <ul className="relative mt-10 space-y-3 text-[0.95rem] text-paper/90">
          {promises.map((p) => (
            <li key={p} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-paper/15">
                <Check className="size-3.5" aria-hidden />
              </span>
              {p}
            </li>
          ))}
        </ul>
      </aside>

      <section className="mx-auto w-full max-w-md self-center lg:max-w-none lg:px-6">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-4 text-display-lg">{title}</h1>
        <div className="mt-4 text-lg leading-relaxed text-muted">{intro}</div>
        <div className="mt-8 rounded-[var(--radius-card)] border border-line bg-paper p-6 shadow-[var(--shadow-soft)] sm:p-8">
          <Suspense fallback={<LoadingState message="Loading…" />}>{children}</Suspense>
        </div>
      </section>
    </Container>
  );
}
