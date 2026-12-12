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
        Practical projects with clear steps, built around the skills you have and the ones you&rsquo;re building. Add
        your own proof as you go, so you have real work to show employers.
      </PageIntro>
      <div className="mt-12">
        <ProjectsView />
      </div>
    </Container>
  );
}
