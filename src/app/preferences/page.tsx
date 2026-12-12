import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { PageIntro } from "@/components/layout/page-intro";
import { PreferenceQuiz } from "@/components/preferences/preference-quiz";

export const metadata: Metadata = { title: "How you like to work" };

export default function PreferencesPage() {
  return (
    <Container className="py-12 sm:py-16">
      <JourneyProgress current="preferences" />
      <PageIntro eyebrow="Work preferences" title="How do you like to work?">
        Ten quick questions. Go with your first instinct.
      </PageIntro>
      <div className="mt-10">
        <PreferenceQuiz />
      </div>
    </Container>
  );
}
