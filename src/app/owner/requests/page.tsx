import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Container } from "@/components/ui/container";
import { PageIntro } from "@/components/layout/page-intro";
import { LoadingState, Notice } from "@/components/ui/status";
import { isOwner, requestedSkills } from "@/lib/server/skill-requests";

export const metadata: Metadata = { title: "Requested skills", robots: { index: false } };

export default function RequestsPage() {
  return (
    <Container className="py-12 sm:py-16">
      <PageIntro eyebrow="Owner" title="Skills people want.">
        Most wanted first. Use this to decide what to add next.
      </PageIntro>
      <div className="mt-10 max-w-2xl">
        <Suspense fallback={<LoadingState message="Loading…" />}>
          <Requests />
        </Suspense>
      </div>
    </Container>
  );
}

async function Requests() {
  await connection();
  if (!(await isOwner())) return <Notice>This page is for the SkillBridge owner. Sign in with the owner&rsquo;s account to see it.</Notice>;
  const rows = await requestedSkills();
  if (!rows.length) return <Notice>Nobody has asked for a skill yet.</Notice>;
  return (
    <table className="w-full text-left text-espresso">
      <thead>
        <tr className="border-b border-line-strong text-sm text-muted">
          <th className="py-3 font-semibold">Skill</th>
          <th className="py-3 font-semibold">People</th>
          <th className="py-3 font-semibold">Last asked</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.skill} className="border-b border-line">
            <td className="py-3 break-words first-letter:uppercase">{r.skill}</td>
            <td className="py-3">{r.people}</td>
            <td className="py-3 text-sm text-muted">{r.last?.slice(0, 10)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
