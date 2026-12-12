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
      <PageIntro eyebrow="Skills profile" title="What your story shows.">
        Transferable skills drawn only from what you told us, each with the evidence behind it.
      </PageIntro>
      <div className="mt-12">
        <SkillsView />
      </div>
    </Container>
  );
}
