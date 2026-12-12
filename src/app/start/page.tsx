import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Notice } from "@/components/ui/status";
import { journeySteps } from "@/lib/journey";

export const metadata: Metadata = { title: "Get started" };

// Placeholder for the journey hub. Stage 2 replaces this with the experience form.
export default function StartPage() {
  return (
    <Container className="py-16">
      <h1 className="text-3xl font-bold tracking-tight text-navy-900">Your SkillBridge journey</h1>
      <p className="mt-3 max-w-2xl text-muted">
        You&rsquo;ll go through these steps in order. Your answers are saved as you go.
      </p>
      <Notice className="mt-6 max-w-2xl">
        The experience form and work-preference check are being built next. This page will take you straight into
        them once they&rsquo;re ready.
      </Notice>
      <ol className="mt-8 grid max-w-2xl gap-3">
        {journeySteps.map((step, index) => (
          <li key={step.slug}>
            <Card className="flex items-start gap-4 p-4">
              <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-navy-50 text-sm font-semibold text-navy-800">
                {index + 1}
              </span>
              <div>
                <p className="font-semibold text-navy-900">{step.title}</p>
                <p className="text-sm text-muted">{step.summary}</p>
              </div>
            </Card>
          </li>
        ))}
      </ol>
      <ButtonLink href="/" variant="secondary" className="mt-8">
        Back to home
      </ButtonLink>
    </Container>
  );
}
