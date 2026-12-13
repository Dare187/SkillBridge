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
      <PageIntro eyebrow="Opportunities" title="Opportunities for You">
        Jobs, internships, graduate programmes, scholarships, training, mentors and volunteering, matched to your skills.
      </PageIntro>
      <div className="mt-12">
        <OpportunitiesView />
      </div>
    </Container>
  );
}
