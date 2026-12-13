import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { PageIntro } from "@/components/layout/page-intro";
import { SkillsView } from "@/components/skills/skills-view";

export const metadata: Metadata = { title: "Your skills" };

export default function SkillsPage() {
  return (
    <Container className="py-12 sm:py-16">
      <JourneyProgress current="skills" />
      <PageIntro eyebrow="Your skills" title="Your skills.">
        Found in what you shared. You decide which ones to keep.
      </PageIntro>
      <div className="mt-10">
        <SkillsView />
      </div>
    </Container>
  );
}
