import { Bot, Briefcase, Gauge, TrendingUp } from "lucide-react";
import { difficultyInfo, type CareerPath } from "@/lib/careers/schema";
import { suitabilityParts } from "@/lib/careers/suitability";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";

const difficultyTone = { low: "sage", moderate: "gold", high: "neutral" } as const;

/** Suitability score with its breakdown. */
export function SuitabilityScore({ path, className }: { path: CareerPath; className?: string }) {
  const s = path.suitability;
  if (!s) return null;
  return (
    <div className={cn("rounded-[var(--radius-control)] border border-line bg-ivory p-4", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-espresso">
          <Gauge className="size-4 text-terracotta-700" aria-hidden /> Indicative fit estimate
        </p>
        <p data-testid="suitability" className="font-display text-4xl text-espresso">
          {s.total}
          <span className="text-lg text-muted">/100</span>
        </p>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted">An indicative estimate, not a scientific measurement, a chance of success or a promise of a job.</p>
      <details className="mt-3 text-xs" data-testid="fit-breakdown">
      <summary className="cursor-pointer font-semibold text-terracotta-700">See the six parts behind it</summary>
      <ul className="mt-3 space-y-2">
        {suitabilityParts.map((part) => {
          const p = s.parts.find((x) => x.key === part.key);
          if (!p) return null;
          return (
            <li key={part.key} className="text-xs">
              <div className="flex items-center justify-between gap-2 text-espresso-700">
                <span>
                  {part.label} <span className="text-muted">({part.weight}%)</span>
                </span>
                <span className={cn("font-semibold", p.insufficient ? "text-muted" : "text-espresso")}>{p.insufficient ? "Not enough info" : `${p.score}/5`}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-beige">
                <div className={cn("h-full rounded-full", p.insufficient ? "bg-taupe/60" : "bg-terracotta")} style={{ width: `${(p.score / 5) * 100}%` }} />
              </div>
              <p className="mt-0.5 text-muted">{p.note}</p>
            </li>
          );
        })}
      </ul>
        <p className="mt-3 leading-relaxed text-muted">
          <span className="font-semibold text-espresso">How it&rsquo;s worked out: </span>
          Each part is scored 1 to 5, weighted as shown, added up and rounded to the nearest 5. Transferable skills,
          experience and interests are calculated by rules from your own evidence. Work-style fit, education and
          demand are estimated by the AI (or by simple rules in demo mode), and use a middle score when there isn&rsquo;t
          enough information.
        </p>
      </details>
    </div>
  );
}

export function DifficultyBadge({ path }: { path: CareerPath }) {
  if (!path.difficulty) return null;
  return (
    <Badge tone={difficultyTone[path.difficulty.level]} title={path.difficulty.reason}>
      {difficultyInfo[path.difficulty.level].label} transition difficulty
    </Badge>
  );
}

/** What the work involves, where it leads, and how AI is changing it. */
export function CareerDetails({ path }: { path: CareerPath }) {
  const f = path.future;
  const o = path.opportunities;
  return (
    <div className="mt-8 space-y-8 border-t border-line pt-6">
      {path.difficulty ? (
        <p className="text-sm leading-relaxed text-espresso-700">
          <span className="font-semibold text-espresso">Transition difficulty: {difficultyInfo[path.difficulty.level].label}. </span>
          {path.difficulty.reason}
        </p>
      ) : null}
      {path.responsibilities.length || path.industries.length ? (
        <div className="grid gap-6 md:grid-cols-2">
          {path.responsibilities.length ? (
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-espresso">
                <Briefcase className="size-4 text-terracotta-700" aria-hidden /> Typical responsibilities
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-espresso-700">
                {path.responsibilities.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {path.industries.length ? (
            <div>
              <p className="text-sm font-semibold text-espresso">Where this work happens</p>
              <p className="mt-2 text-sm text-espresso-700">{path.industries.join(", ")}</p>
            </div>
          ) : null}
        </div>
      ) : null}
      {o && (o.jobTitles.length || o.progression || o.independentWork) ? (
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-espresso">
            <TrendingUp className="size-4 text-terracotta-700" aria-hidden /> Opportunities
          </p>
          <div className="mt-2 grid gap-3 text-sm text-espresso-700 md:grid-cols-3">
            {o.jobTitles.length ? (
              <p>
                <span className="font-semibold text-espresso">Job titles to look for: </span>
                {o.jobTitles.join(", ")}
              </p>
            ) : null}
            {o.progression ? (
              <p>
                <span className="font-semibold text-espresso">Where it leads: </span>
                {o.progression}
              </p>
            ) : null}
            {o.independentWork ? (
              <p>
                <span className="font-semibold text-espresso">Freelance or remote: </span>
                {o.independentWork}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
      {f ? (
        <section aria-label="Future of work and AI" className="rounded-[var(--radius-control)] bg-sand/50 p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-espresso">
            <Bot className="size-4 text-terracotta-700" aria-hidden /> Future of work and AI
          </p>
          <div className="mt-3 grid gap-4 text-sm md:grid-cols-3">
            {[
              { title: "Likely to stay valuable", items: f.lasting },
              { title: "Increasingly supported by AI", items: f.automation },
              { title: "Emerging skills to build", items: f.emerging },
            ].map((col) =>
              col.items.length ? (
                <div key={col.title}>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{col.title}</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-espresso-700">
                    {col.items.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
          </div>
          {f.futureProofing ? <p className="mt-3 text-sm text-espresso-700">{f.futureProofing}</p> : null}
          <p className="mt-2 text-xs text-muted">An outlook based on current trends, not a prediction. AI changes tasks more often than it replaces whole careers.</p>
        </section>
      ) : null}
    </div>
  );
}
