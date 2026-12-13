import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { PageIntro } from "@/components/layout/page-intro";
import { RoadmapView } from "@/components/roadmap/roadmap-view";

export const metadata: Metadata = { title: "Your 90-day roadmap" };

export default function RoadmapPage() {
  return (
    <Container className="py-12 sm:py-16">
      <JourneyProgress current="roadmap" />
      <PageIntro eyebrow="90-day roadmap" title="Ninety days, one step at a time.">
        Learn, build, then get ready. Tick off tasks as you go. Your progress saves automatically.
      </PageIntro>
      <div className="mt-10">
        <RoadmapView />
      </div>
    </Container>
  );
}
