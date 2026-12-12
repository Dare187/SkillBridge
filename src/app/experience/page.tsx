import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { PageIntro } from "@/components/layout/page-intro";
import { ExperienceWizard } from "@/components/experience/experience-wizard";

export const metadata: Metadata = { title: "Your experience" };

export default function ExperiencePage() {
  return (
    <Container className="py-12 sm:py-16">
      <JourneyProgress current="experience" />
      <PageIntro eyebrow="Your story" title="Tell us what you've done.">
        Everything counts, not just jobs and qualifications. Add what you can and skip what doesn&rsquo;t apply. Your
        answers are saved each time you continue.
      </PageIntro>
      <div className="mt-12">
        <ExperienceWizard />
      </div>
    </Container>
  );
}
