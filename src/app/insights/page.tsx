import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { PageIntro } from "@/components/layout/page-intro";
import { InsightsView } from "@/components/insights/insights-view";

export const metadata: Metadata = { title: "Your combined profile" };

export default function InsightsPage() {
  return (
    <Container className="py-12 sm:py-16">
      <JourneyProgress current="insights" />
      <PageIntro eyebrow="Your combined profile" title="Your skills and how you like to work, together.">
        Your skills show what you can do. Your work preferences only describe the kind of place you may enjoy doing it.
        They never limit your options.
      </PageIntro>
      <div className="mt-12">
        <InsightsView />
      </div>
    </Container>
  );
}
