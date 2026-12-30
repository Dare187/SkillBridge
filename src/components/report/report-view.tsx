"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Printer } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { difficultyInfo, gapTypeLabels, gapTypes, readinessInfo } from "@/lib/careers/schema";
import type { Report } from "@/lib/report/build";
import { levelLabels } from "@/lib/preferences/scoring";
import { applicationInfo } from "@/lib/skills/schema";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState, Notice } from "@/components/ui/status";
import { DifficultyBadge, SuitabilityScore } from "@/components/careers/career-details";
import { TraitProfileSection } from "@/components/insights/trait-profile";
import { daysLabel } from "@/lib/learn/plan";

const typeLabel = { demonstrated: "Shown", "self-reported": "Self-reported", inferred: "Possible" } as const;
const missingInfo = {
  skills: { label: "find your skills", href: "/skills" },
  preferences: { label: "answer the work-preference questions", href: "/preferences" },
  insights: { label: "bring your results together", href: "/insights" },
  careers: { label: "see your career paths", href: "/careers" },
} as const;

function Section({ n, title, children, id }: { n: number; title: string; children: ReactNode; id: string }) {
  return (
    <section id={id} data-report-section={n} className="break-inside-avoid-page border-t border-line pt-10 print:pt-6">
      <p className="label-caps text-terracotta-700">Section {n}</p>
      <h2 className="mt-2 font-display text-4xl sm:text-5xl">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

const Empty = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted">{children}</p>;

export function ReportView() {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setReport((await api<{ report: Report }>("/api/report")).report);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We couldn't load your report.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  if (error) return <ErrorState message={error} action={<Button onClick={load}>Try again</Button>} />;
  if (!report) return <LoadingState message="Putting your report together…" />;

  if (report.missing.includes("careers")) {
    const first = missingInfo[report.missing[0]];
    return (
      <Notice className="max-w-xl">
        <p>Your report comes together once you&rsquo;ve seen your career paths. Next, {first.label}.</p>
        <ButtonLink href={first.href} className="mt-4">
          Continue
        </ButtonLink>
      </Notice>
    );
  }

  const skillName = (id: string) => report.skillNames[id] ?? null;
  const { profile, personality, strengths } = report;

  return (
    <div className="space-y-12">
      {report.mode === "demo" ? (
        <Notice tone="gold" className="print:hidden">
          <strong className="font-semibold">Sample report</strong> from simple rules.
        </Notice>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <nav aria-label="Report sections" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-terracotta-700">
          {["Profile", "Work style", "Strengths", "Careers", "Gaps", "Future of work", "Roadmap", "Start here", "Next steps"].map((t, i) => (
            <a key={t} href={`#s${i + 1}`} className="hover:underline">
              {i + 1}. {t}
            </a>
          ))}
        </nav>
        <Button variant="secondary" onClick={() => window.print()}>
          <Printer className="size-4" aria-hidden /> Print or save as PDF
        </Button>
      </div>

      <Section n={1} id="s1" title="Personal profile">
        {profile.summary ? <p className="max-w-3xl text-lg leading-relaxed text-espresso-700">{profile.summary}</p> : null}
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="font-semibold text-espresso">Age range</dt>
            <dd className="text-espresso-700">{profile.ageBand ?? "Not given"}</dd>
          </div>
          <div>
            <dt className="font-semibold text-espresso">Interests</dt>
            <dd className="text-espresso-700">{profile.interests.length ? profile.interests.join(", ") : "None picked yet"}</dd>
          </div>
          <div>
            <dt className="font-semibold text-espresso">Preferred setting</dt>
            <dd className="text-espresso-700">{profile.setting ?? "Not answered"}</dd>
          </div>
        </dl>
        {profile.experience.length ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {profile.experience.map((s) => (
              <div key={s.key} className="rounded-[var(--radius-control)] bg-ivory p-4">
                <p className="text-sm font-semibold text-espresso">{s.title}</p>
                <ul className="mt-1 space-y-1 text-sm text-espresso-700">
                  {s.entries.map((e, i) => (
                    <li key={i}>
                      {e.title}
                      {e.organisation ? <span className="text-muted"> · {e.organisation}</span> : null}
                      {e.period ? <span className="text-muted"> · {e.period}</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null}
      </Section>

      <Section n={2} id="s2" title="Work style and traits">
        <p className="max-w-3xl text-sm text-muted">
          Two views: how you said you like to work, and the traits your experiences show. Neither is a clinical or psychological assessment.
        </p>
        {personality.preferences.length ? (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {personality.preferences.map((d) => (
              <li key={d.key} className="rounded-[var(--radius-control)] border border-line bg-paper p-4 text-sm">
                <p className="font-semibold text-espresso">{d.label}</p>
                <p className="text-espresso-700">
                  {d.average.toFixed(1)} / 5 · {levelLabels[d.level]}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>You haven&rsquo;t answered the work-preference questions yet.</Empty>
        )}
        <div className="mt-8">
          <h3 className="font-display text-3xl">Trait profile</h3>
          <div className="mt-4">
            {personality.traits ? <TraitProfileSection profile={personality.traits} skillName={skillName} compact /> : <Empty>Bring your results together to see your trait profile.</Empty>}
          </div>
        </div>
      </Section>

      <Section n={3} id="s3" title="Hidden strengths and transferable skills">
        {strengths.themes.length ? (
          <div className="grid gap-4 md:grid-cols-3">
            {strengths.themes.map((t) => (
              <Card key={t.title} className="p-5">
                <p className="font-semibold text-espresso">{t.title}</p>
                <p className="mt-1 text-sm text-espresso-700">{t.explanation}</p>
              </Card>
            ))}
          </div>
        ) : null}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {strengths.byCategory.map((c) => (
            <div key={c.category}>
              <p className="label-caps text-muted">{c.category}</p>
              <ul className="mt-2 space-y-2">
                {c.skills.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold text-espresso">{s.name}</span>
                    <Badge tone="neutral" className="capitalize">{s.level}</Badge>
                    <Badge tone={s.type === "demonstrated" ? "sage" : s.type === "inferred" ? "neutral" : "gold"}>{typeLabel[s.type]}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {strengths.transferable.length ? (
          <div className="mt-8 rounded-[var(--radius-control)] bg-ivory p-5 text-sm">
            <p className="font-semibold text-espresso">Where your skills carry over</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-espresso-700">
              {strengths.transferable.map((s) => (
                <li key={s.id}>
                  <span className="font-semibold">{s.name}</span>
                  {s.hidden ? " (a hidden strength)" : ""}
                  {s.transferableTo ? `: ${s.transferableTo}` : ""}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <h3 className="mt-10 font-display text-3xl">Evidence summary</h3>
        <p className="mt-1 max-w-3xl text-sm text-muted">What you know, what you&rsquo;ve actually done, and how strongly your evidence supports it.</p>
        <div className="mt-4 overflow-x-auto rounded-[var(--radius-card)] border border-line bg-paper">
          <table data-testid="evidence-summary" className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-ivory">
              <tr>
                {["Skill", "Source of evidence", "Application level", "Proficiency", "Confidence"].map((h) => (
                  <th key={h} scope="col" className="label-caps px-4 py-2 font-normal">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="align-top text-espresso-700">
              {strengths.evidence.map((s) => (
                <tr key={s.id} className="border-t border-line">
                  <th scope="row" className="px-4 py-3 font-semibold text-espresso">{s.name}</th>
                  <td className="px-4 py-3">{s.sources.join("; ")}</td>
                  <td className="px-4 py-3">
                    {applicationInfo[s.application].n}. {applicationInfo[s.application].label}
                  </td>
                  <td className="px-4 py-3 capitalize">{s.level}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="capitalize">{s.confidence}</span>
                    {s.confidenceScore !== null ? <span className="text-muted"> · {s.confidenceScore}/100</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-muted">
          &ldquo;Shown&rdquo; means your own examples show it. &ldquo;Self-reported&rdquo; means you told us. &ldquo;Possible&rdquo; is a guess worth testing. None of these are verified by SkillBridge.
        </p>
      </Section>

      <Section n={4} id="s4" title="Career recommendations">
        {report.careersIntro ? <p className="max-w-3xl leading-relaxed text-espresso-700">{report.careersIntro}</p> : null}
        <ol className="mt-6 space-y-6">
          {report.careers.map((p, i) => (
            <li key={p.id} data-report-career={p.id}>
              <Card className="grid gap-6 p-6 md:grid-cols-[1fr_minmax(260px,340px)]">
                <div>
                  <p className="label-caps text-terracotta-700">Path {i + 1}</p>
                  <h3 className="mt-1 font-display text-3xl">{p.title}</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge tone="neutral">{readinessInfo[p.readiness].label}</Badge>
                    <DifficultyBadge path={p} />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-espresso-700">{p.summary}</p>
                  <p className="mt-3 text-sm leading-relaxed text-espresso-700">
                    <span className="font-semibold text-espresso">Why it suits you: </span>
                    {p.whyFit}
                  </p>
                  <p className="mt-3 text-sm text-espresso-700">
                    <span className="font-semibold text-espresso">Skills you bring: </span>
                    {p.matchedSkills
                      .filter((m) => skillName(m.skillId))
                      .map((m) => {
                        const a = report.skillApplications[m.skillId];
                        return `${skillName(m.skillId)}${a ? ` (${applicationInfo[a].short.toLowerCase()})` : ""}`;
                      })
                      .join(", ")}
                  </p>
                  {p.opportunities?.jobTitles.length ? (
                    <p className="mt-3 text-sm text-espresso-700">
                      <span className="font-semibold text-espresso">Job titles: </span>
                      {p.opportunities.jobTitles.join(", ")}
                    </p>
                  ) : null}
                </div>
                <SuitabilityScore path={p} />
              </Card>
            </li>
          ))}
        </ol>
      </Section>

      <Section n={5} id="s5" title="Skills gap analysis">
        <div className="space-y-6">
          {report.careers.map((p) => (
            <div key={p.id}>
              <h3 className="font-semibold text-espresso">{p.title}</h3>
              {p.gaps.length ? (
                <div className="mt-2 overflow-x-auto rounded-[var(--radius-card)] border border-line bg-paper">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="bg-ivory">
                      <tr>
                        {["Gap", "Type", "Importance", "How to build it"].map((h) => (
                          <th key={h} scope="col" className="label-caps px-4 py-2 font-normal">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="align-top text-espresso-700">
                      {[...p.gaps]
                        .sort((a, b) => gapTypes.indexOf(a.type) - gapTypes.indexOf(b.type))
                        .map((g) => (
                          <tr key={g.name} className="border-t border-line">
                            <th scope="row" className="px-4 py-3 font-semibold text-espresso">{g.name}</th>
                            <td className="px-4 py-3">{gapTypeLabels[g.type]}</td>
                            <td className="px-4 py-3 capitalize">{g.importance}</td>
                            <td className="px-4 py-3">{g.howToBuild}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty>No gaps named for this path.</Empty>
              )}
            </div>
          ))}
        </div>
      </Section>

      <Section n={6} id="s6" title="Future of work and AI readiness">
        <div className="grid gap-4 md:grid-cols-3">
          {report.careers.map((p) => (
            <Card key={p.id} className="p-5 text-sm">
              <p className="font-semibold text-espresso">{p.title}</p>
              {p.future ? (
                <div className="mt-2 space-y-2 text-espresso-700">
                  {p.future.lasting.length ? <p><span className="font-semibold">Stays valuable: </span>{p.future.lasting.join("; ")}</p> : null}
                  {p.future.automation.length ? <p><span className="font-semibold">AI increasingly helps with: </span>{p.future.automation.join("; ")}</p> : null}
                  {p.future.emerging.length ? <p><span className="font-semibold">Skills to add: </span>{p.future.emerging.join("; ")}</p> : null}
                  {p.future.futureProofing ? <p>{p.future.futureProofing}</p> : null}
                </div>
              ) : (
                <Empty>Refresh your career paths to see this.</Empty>
              )}
            </Card>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">AI is changing how this work is done. These are informed views, not predictions.</p>
      </Section>

      <Section n={7} id="s7" title="Your roadmap">
        {report.roadmap ? (
          <>
            <h3 className="font-semibold text-espresso">{report.roadmap.name}</h3>
            <p className="mt-1 text-sm text-muted">
              {report.roadmap.totalDays} days at {report.roadmap.minutesPerDay} minutes a day · {report.roadmap.done} of {report.roadmap.steps} steps completed
            </p>
            <ol className="mt-4 space-y-3 text-sm">
              {report.roadmap.skills.map((s) => (
                <li key={s.id} className="rounded-[var(--radius-control)] border border-line bg-paper px-4 py-3">
                  <p className="font-semibold text-espresso">{s.name}</p>
                  <p className="text-muted">
                    {daysLabel(s.days)} · {s.done} of {s.steps} steps completed
                  </p>
                  <p className="mt-1 text-espresso-700">{s.outcome}</p>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-xs text-muted">Completed steps are self-reported. This is a solid start, not expertise.</p>
          </>
        ) : (
          <p className="text-sm text-muted">
            Not chosen yet. <a href="/roadmap" className="text-terracotta-700 underline print:no-underline">Choose a skill set</a>
          </p>
        )}
      </Section>

      <Section n={8} id="s8" title="Recommended starting point">
        {report.startingPoint ? (
          <div data-testid="starting-point" className="rounded-[var(--radius-card)] bg-espresso p-8 text-ivory">
            <p className="label-caps text-terracotta">Start with</p>
            <p className="mt-2 font-display text-4xl text-ivory">{report.startingPoint.title}</p>
            <ul className="mt-4 list-disc space-y-1 pl-5 text-beige">
              {report.startingPoint.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-beige">This is a suggestion, not a decision. You can start with whichever path matters most to you.</p>
          </div>
        ) : (
          <Empty>See your career paths first.</Empty>
        )}
      </Section>

      <Section n={9} id="s9" title="Next steps">
        <ol className="space-y-3">
          {report.nextSteps.map((s, i) => (
            <li key={s.title} data-next-step className="flex gap-4 rounded-[var(--radius-control)] border border-line bg-paper p-4">
              <span className="font-display text-3xl text-terracotta-700">{i + 1}</span>
              <span>
                <a href={s.href} className="font-semibold text-espresso hover:underline">{s.title}</a>
                <span className="mt-1 block text-sm text-espresso-700">{s.detail}</span>
              </span>
            </li>
          ))}
        </ol>
      </Section>

      <p className="border-t border-line pt-6 text-xs leading-relaxed text-muted">
        This report is guidance from your own answers and examples. It doesn&rsquo;t guarantee a job or income, and the
        choice of what to do next is yours. Transition difficulty labels: {Object.values(difficultyInfo).map((d) => d.label).join(", ")}.
      </p>
    </div>
  );
}
