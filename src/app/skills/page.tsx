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
      <PageIntro eyebrow="Your skills" title="Here are the skills we've discovered.">
        Drawn only from what you shared, each with the evidence behind it. You decide which ones go into your profile.
      </PageIntro>
      <div className="mt-12">
        <SkillsView />
      </div>
    </Container>
  );
}
