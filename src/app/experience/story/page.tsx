import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { PageIntro } from "@/components/layout/page-intro";
import { ExperienceWizard } from "@/components/experience/experience-wizard";

export const metadata: Metadata = { title: "Your stories" };

export default function StoryPage() {
  return (
    <Container className="py-12 sm:py-16">
      <JourneyProgress current="experience" />
      <PageIntro eyebrow="Optional" title="Tell it in your own words.">
        Add jobs, studies, side hustles or anything else you&rsquo;d like to describe in more detail. Skip any part that
        doesn&rsquo;t apply. Your answers are saved each time you continue.
      </PageIntro>
      <div className="mt-12">
        <ExperienceWizard />
      </div>
    </Container>
  );
}
