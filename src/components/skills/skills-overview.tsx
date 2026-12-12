import { applicationInfo, applicationOf, type Confidence, type SkillAnalysis, type SkillReview } from "@/lib/skills/schema";
import { Card } from "@/components/ui/card";

const confidenceLabel: Record<Confidence, string> = { high: "High", medium: "Medium", low: "Low" };
const rank: Record<Confidence, number> = { high: 0, medium: 1, low: 2 };

/**
 * The analysis at a glance: a table of skill, evidence, explanation and confidence, then the
 * person's strongest and transferable skills, skills to develop and where their skills apply.
 */
export function SkillsOverview({ analysis, decisions }: { analysis: SkillAnalysis; decisions: SkillReview }) {
  const skills = analysis.skills
    .filter((s) => decisions[s.id]?.status !== "removed")
    .map((s) => ({ ...s, name: decisions[s.id]?.name ?? s.name, explanation: decisions[s.id]?.explanation ?? s.explanation }));
  const strongest = [...skills]
    .filter((s) => s.type !== "inferred")
    .sort((a, b) => rank[a.confidence] - rank[b.confidence] || (b.confidenceScore ?? 0) - (a.confidenceScore ?? 0))
    .slice(0, 3);
  const transferable = skills.filter((s) => s.transferable);
  const toDevelop = analysis.skillsToDevelop ?? [];
  const applications = analysis.careerApplications ?? [];

  return (
    <section className="mt-12" aria-labelledby="glance-heading">
      <h2 id="glance-heading" className="font-display text-4xl">
        At a glance
      </h2>
      <div className="mt-6 overflow-x-auto rounded-[var(--radius-card)] border border-line bg-paper">
        <table className="w-full min-w-[760px] text-left text-sm">
          <caption className="sr-only">Your skills with supporting evidence, explanation, how you applied it, level and confidence</caption>
          <thead className="bg-sand/70">
            <tr>
              {["Skill", "Supporting evidence", "Explanation", "Applied", "Level", "Confidence"].map((h) => (
                <th key={h} scope="col" className="label-caps px-4 py-3 font-normal text-muted">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {skills.map((s) => (
              <tr key={s.id} className="border-t border-line align-top">
                <th scope="row" className="px-4 py-3 font-semibold text-espresso">
                  {s.name}
                  {s.hidden ? <span className="mt-1 block text-xs font-normal text-terracotta-700">Hidden skill</span> : null}
                  <span className="mt-1 block text-xs font-normal text-muted">{s.category}</span>
                </th>
                <td className="px-4 py-3 text-espresso-700">
                  {s.evidence[0].kind === "image" ? s.evidence[0].quote : <>&ldquo;{s.evidence[0].quote}&rdquo;</>}
                </td>
                <td className="px-4 py-3 text-espresso-700">{s.explanation}</td>
                <td className="px-4 py-3 text-espresso-700" title={applicationInfo[applicationOf(s)].detail}>
                  <span className="whitespace-nowrap">{applicationInfo[applicationOf(s)].short}</span>
                  <span className="block text-xs text-muted">Level {applicationInfo[applicationOf(s)].n} of 4</span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap capitalize text-espresso-700">{s.level ?? "beginner"}</td>
                <td className="px-4 py-3 whitespace-nowrap text-sage-700">
                  {confidenceLabel[s.confidence]}
                  {s.confidenceScore !== null && s.confidenceScore !== undefined ? <span className="block text-xs text-muted">{s.confidenceScore}/100</span> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted">
        <span className="font-semibold">Applied</span> is how you&rsquo;ve used a skill, separate from its level:{" "}
        {Object.values(applicationInfo).map((a) => `${a.n} ${a.label.toLowerCase()}`).join(", ")}.{" "}
        <span className="font-semibold">Confidence</span> (0&ndash;100) shows how clearly your evidence supports it, not how impressive it is. Skills you only name or pick from a list stay low.
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card>
          <h3 className="label-caps text-terracotta-700">Your strongest skills</h3>
          {strongest.length ? (
            <ul className="mt-3 space-y-1 text-espresso">
              {strongest.map((s) => (
                <li key={s.id}>
                  {s.name} <span className="text-sm text-muted">({confidenceLabel[s.confidence].toLowerCase()} confidence)</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted">Add more detail about what you&rsquo;ve done to show your strongest skills.</p>
          )}
        </Card>
        <Card>
          <h3 className="label-caps text-terracotta-700">Transferable skills</h3>
          {transferable.length ? (
            <ul className="mt-3 space-y-2 text-espresso">
              {transferable.map((s) => (
                <li key={s.id}>
                  {s.name}
                  {s.transferableTo ? <span className="block text-sm text-muted">Useful in {s.transferableTo}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted">None marked yet.</p>
          )}
        </Card>
        {toDevelop.length ? (
          <Card>
            <h3 className="label-caps text-terracotta-700">Skills to develop</h3>
            <p className="mt-1 text-xs text-muted">Not skills you have yet: ones that would widen your options.</p>
            <ul className="mt-3 space-y-2 text-espresso">
              {toDevelop.map((g) => (
                <li key={g.name}>
                  {g.name}
                  <span className="block text-sm text-muted">{g.reason}</span>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
        {applications.length ? (
          <Card>
            <h3 className="label-caps text-terracotta-700">Where you could use them</h3>
            <ul className="mt-3 space-y-2 text-espresso">
              {applications.map((c) => (
                <li key={c.title}>
                  {c.title}
                  <span className="block text-sm text-muted">{c.explanation}</span>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
      </div>
    </section>
  );
}
