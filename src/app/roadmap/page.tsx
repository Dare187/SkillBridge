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
        Pick a career path and how much time you have. We&rsquo;ll plan 30 days to learn, 30 days to build something
        real, and 30 days to get ready for opportunities.
      </PageIntro>
      <div className="mt-12">
        <RoadmapView />
      </div>
    </Container>
  );
}
