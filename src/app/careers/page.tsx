import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { PageIntro } from "@/components/layout/page-intro";
import { CareersView } from "@/components/careers/careers-view";

export const metadata: Metadata = { title: "Your career paths" };

export default function CareersPage() {
  return (
    <Container className="py-12 sm:py-16">
      <JourneyProgress current="careers" />
      <PageIntro eyebrow="Career paths" title="Where your skills can take you.">
        Careers that use the skills you already have. Pick one to see the roadmap for it.
      </PageIntro>
      <div className="mt-10">
        <CareersView />
      </div>
    </Container>
  );
}
