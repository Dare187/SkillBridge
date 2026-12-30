import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { PageIntro } from "@/components/layout/page-intro";
import { SkillPathView } from "@/components/learn/skill-path-view";
import { findSkillPath, skillPaths } from "@/lib/learn/catalogue";

type Props = { params: Promise<{ skill: string }> };

export const generateStaticParams = () => skillPaths.map((p) => ({ skill: p.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: findSkillPath((await params).skill)?.name ?? "Learn a skill" };
}

export default async function SkillPage({ params }: Props) {
  const path = findSkillPath((await params).skill);
  if (!path) notFound();
  return (
    <Container className="py-12 sm:py-16">
      <PageIntro eyebrow="Learn a skill" title={path.name}>
        {path.summary}
      </PageIntro>
      <div className="mt-10">
        <SkillPathView skillId={path.id} />
      </div>
    </Container>
  );
}
