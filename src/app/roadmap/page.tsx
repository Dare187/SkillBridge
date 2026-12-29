import type { Metadata } from "next";
import Link from "next/link";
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
      <p className="mt-6 text-sm text-espresso-700">
        Want to learn one skill first?{" "}
        <Link href="/learn" className="font-semibold text-terracotta-700 underline underline-offset-4">
          Pick a skill and follow it day by day
        </Link>
      </p>
      <div className="mt-10">
        <RoadmapView />
      </div>
    </Container>
  );
}
