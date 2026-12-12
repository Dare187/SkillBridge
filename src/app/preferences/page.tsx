import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { PreferenceQuiz } from "@/components/preferences/preference-quiz";

export const metadata: Metadata = { title: "How you like to work" };

export default function PreferencesPage() {
  return (
    <Container className="py-12">
      <JourneyProgress current="preferences" />
      <h1 className="text-3xl font-bold tracking-tight text-navy-900">How do you like to work?</h1>
      <p className="mt-3 max-w-2xl text-muted">Ten quick questions. Go with your first instinct.</p>
      <div className="mt-8">
        <PreferenceQuiz />
      </div>
    </Container>
  );
}
