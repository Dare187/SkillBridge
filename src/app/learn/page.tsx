import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { PageIntro } from "@/components/layout/page-intro";
import { SkillPicker } from "@/components/learn/skill-picker";

export const metadata: Metadata = { title: "Learn a skill" };

export default function LearnPage() {
  return (
    <Container className="py-12 sm:py-16">
      <PageIntro eyebrow="Learn a skill" title="Pick a skill. We'll take you there.">
        Each step opens the exact lesson you need. Send in what you did, and the next step opens.
      </PageIntro>
      <div className="mt-10">
        <SkillPicker />
      </div>
    </Container>
  );
}
