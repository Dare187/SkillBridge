import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { PreferenceResultView } from "@/components/preferences/preference-result";

export const metadata: Metadata = { title: "Your work preferences" };

export default function PreferenceResultPage() {
  return (
    <Container className="py-12">
      <JourneyProgress current="preferences" />
      <h1 className="text-3xl font-bold tracking-tight text-navy-900">Your work preferences</h1>
      <div className="mt-8">
        <PreferenceResultView />
      </div>
    </Container>
  );
}
