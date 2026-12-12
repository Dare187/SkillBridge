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
        Paths built on skills you&rsquo;ve already shown or told us about, with the skills to build next. How you like
        to work helps order them, but never rules anything out.
      </PageIntro>
      <div className="mt-12">
        <CareersView />
      </div>
    </Container>
  );
}
