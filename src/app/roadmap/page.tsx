import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { PageIntro } from "@/components/layout/page-intro";
import { SkillRoadmap } from "@/components/roadmap/skill-roadmap";

export const metadata: Metadata = { title: "Your roadmap" };

export default function RoadmapPage() {
  return (
    <Container className="py-12 sm:py-16">
      <JourneyProgress current="roadmap" />
      <PageIntro eyebrow="My roadmap" title="Learn a tech skill, one step at a time.">
        Each skill set has its own number of days. We send you straight to every lesson.
      </PageIntro>
      <div className="mt-10">
        <SkillRoadmap />
      </div>
    </Container>
  );
}
