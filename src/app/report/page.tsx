import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { PageIntro } from "@/components/layout/page-intro";
import { ReportView } from "@/components/report/report-view";

export const metadata: Metadata = { title: "Your career report" };

export default function ReportPage() {
  return (
    <Container className="py-12 sm:py-16 print:py-0">
      <PageIntro eyebrow="Career discovery report" title="Everything in one place.">
        Your profile, strengths, three career paths with scores, the gaps to close, how AI is changing the work, your
        roadmaps, where to start and what to do next. Print it or save it as a PDF to share.
      </PageIntro>
      <div className="mt-12">
        <ReportView />
      </div>
    </Container>
  );
}
