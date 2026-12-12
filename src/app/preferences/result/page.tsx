import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { PageIntro } from "@/components/layout/page-intro";
import { PreferenceResultView } from "@/components/preferences/preference-result";

export const metadata: Metadata = { title: "Your work preferences" };

export default function PreferenceResultPage() {
  return (
    <Container className="py-12 sm:py-16">
      <JourneyProgress current="preferences" />
      <PageIntro eyebrow="Work preferences" title="Your way of working." />
      <div className="mt-10">
        <PreferenceResultView />
      </div>
    </Container>
  );
}
