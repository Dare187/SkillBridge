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
      <PageIntro eyebrow="Career paths" title="Where Can Your Skills Take You?">
        Two or three realistic paths built on skills you&rsquo;ve shown or told us about: why each may suit you, the
        evidence behind it, what&rsquo;s missing and what to do next. How you like to work helps order them, but never rules anything out.
      </PageIntro>
      <div className="mt-12">
        <CareersView />
      </div>
    </Container>
  );
}
