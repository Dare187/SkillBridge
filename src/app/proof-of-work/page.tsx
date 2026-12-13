import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JourneyProgress } from "@/components/journey/journey-progress";
import { PageIntro } from "@/components/layout/page-intro";
import { ProjectsView } from "@/components/proof/projects-view";

export const metadata: Metadata = { title: "Proof of work" };

export default function ProofOfWorkPage() {
  return (
    <Container className="py-12 sm:py-16">
      <JourneyProgress current="proof-of-work" />
      <PageIntro eyebrow="Proof of work" title="Build Proof of Your Skills">
        Real projects you can show employers. Start one, tick off the steps, then add your proof.
      </PageIntro>
      <div className="mt-12">
        <ProjectsView />
      </div>
    </Container>
  );
}
