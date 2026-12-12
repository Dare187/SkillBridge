import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { LoadingState } from "@/components/ui/status";
import { DiscoverFlow } from "@/components/discover/discover-flow";

export const metadata: Metadata = { title: "What have you done?" };

export default function ExperiencePage() {
  return (
    <Container className="py-12 sm:py-16">
      <JourneyProgress current="experience" />
      <Suspense fallback={<LoadingState message="Loading…" />}>
        <DiscoverFlow />
      </Suspense>
    </Container>
  );
}
