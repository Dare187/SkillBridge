import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { PageIntro } from "@/components/layout/page-intro";
import { OpportunitiesView } from "@/components/opportunities/opportunities-view";

export const metadata: Metadata = { title: "Opportunities" };

export default function OpportunitiesPage() {
  return (
    <Container className="py-12 sm:py-16">
      <JourneyProgress current="opportunities" />
      <PageIntro eyebrow="Opportunities" title="Places to use what you've built.">
        Jobs, internships, training, mentors and communities, matched to your career paths, your skills and the skills
        you&rsquo;re building. Each one shows why it was suggested.
      </PageIntro>
      <div className="mt-12">
        <OpportunitiesView />
      </div>
    </Container>
  );
}
