import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { ExperienceWizard } from "@/components/experience/experience-wizard";

export const metadata: Metadata = { title: "Your experience" };

export default function ExperiencePage() {
  return (
    <Container className="py-12">
      <JourneyProgress current="experience" />
      <h1 className="text-3xl font-bold tracking-tight text-navy-900">Tell us your story</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Everything counts, not just jobs and qualifications. Add what you can; you can skip sections and come back
        later. Your answers are saved each time you continue.
      </p>
      <div className="mt-10">
        <ExperienceWizard />
      </div>
    </Container>
  );
}
