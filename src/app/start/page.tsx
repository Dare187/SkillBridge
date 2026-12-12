import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Notice } from "@/components/ui/status";
import { PageIntro } from "@/components/layout/page-intro";
import { journeySteps } from "@/lib/journey";

export const metadata: Metadata = { title: "Get started" };

export default function StartPage() {
  return (
    <Container className="grid gap-14 py-14 sm:py-20 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
      <div>
        <PageIntro eyebrow="Before you begin" title="Your SkillBridge journey.">
          Seven steps, in order. Your answers are saved on this device as you go, so you can stop and come back.
        </PageIntro>
        <Notice className="mt-8 max-w-md">
          We only use what you tell us. Please don&rsquo;t include private details like your address, ID numbers or
          health information.
        </Notice>
        <ButtonLink href="/experience" size="lg" className="mt-8">
          Start with your experience
        </ButtonLink>
      </div>

      <ol className="relative space-y-2">
        {journeySteps.map((step, index) => (
          <li key={step.slug} className="relative flex gap-5 pb-6 last:pb-0">
            {index < journeySteps.length - 1 ? (
              <span aria-hidden className="absolute left-[17px] top-10 bottom-0 w-px bg-line-strong" />
            ) : null}
            <span
              className={
                index === 0
                  ? "relative flex size-9 shrink-0 items-center justify-center rounded-full bg-terracotta font-display text-espresso-900"
                  : "relative flex size-9 shrink-0 items-center justify-center rounded-full border border-line-strong bg-paper font-display text-muted"
              }
            >
              {index + 1}
            </span>
            <div className="pt-1">
              <p className="font-semibold text-espresso">{step.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{step.summary}</p>
            </div>
          </li>
        ))}
      </ol>
    </Container>
  );
}
