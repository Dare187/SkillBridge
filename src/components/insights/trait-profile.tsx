import { traitInfo, type TraitProfile } from "@/lib/traits/schema";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";

const meaning = ["", "Very limited evidence", "Emerging", "Moderately shown", "Strongly shown", "Exceptionally strong evidence"];

/** The ten-trait profile: scores from evidence, with "not yet established" where evidence is thin. */
export function TraitProfileSection({ profile, skillName, compact = false }: { profile: TraitProfile; skillName: (id: string) => string | null; compact?: boolean }) {
  const ordered = [...profile.traits].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  return (
    <div>
      <p className="max-w-3xl leading-relaxed text-espresso-700">{profile.personalitySummary}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-[var(--radius-control)] bg-ivory p-4">
          <p className="text-sm font-semibold text-espresso">Strongest traits</p>
          <p className="mt-1 text-sm text-espresso-700">{profile.dominant.length ? profile.dominant.map((k) => traitInfo[k].label).join(", ") : "Not enough evidence yet."}</p>
        </div>
        <div className="rounded-[var(--radius-control)] bg-ivory p-4">
          <p className="text-sm font-semibold text-espresso">Also showing</p>
          <p className="mt-1 text-sm text-espresso-700">{profile.secondary.length ? profile.secondary.map((k) => traitInfo[k].label).join(", ") : "Add more experiences to see more."}</p>
        </div>
      </div>

      <ul className="mt-6 divide-y divide-line rounded-[var(--radius-card)] border border-line bg-paper">
        {ordered.map((t) => {
          const names = t.skillIds.map(skillName).filter((n): n is string => !!n);
          return (
            <li key={t.key} data-trait={t.key} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-semibold text-espresso">{traitInfo[t.key].label}</p>
                {t.score === null ? (
                  <Badge tone="neutral">Not yet established</Badge>
                ) : (
                  <span className="flex items-center gap-2" aria-label={`${t.score} out of 5: ${meaning[t.score]}`}>
                    <span className="flex gap-1" aria-hidden>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span key={n} className={cn("size-2.5 rounded-full", n <= t.score! ? "bg-terracotta" : "bg-beige")} />
                      ))}
                    </span>
                    <span className="text-sm font-semibold text-espresso">{t.score}/5</span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm leading-relaxed text-espresso-700">{t.interpretation}</p>
              {!compact && t.score !== null ? (
                <div className="mt-2 grid gap-1 text-xs leading-relaxed text-muted sm:grid-cols-2">
                  <p>
                    <span className="font-semibold text-espresso-700">At work: </span>
                    {t.professionalUse}
                  </p>
                  {t.development ? (
                    <p>
                      <span className="font-semibold text-espresso-700">To grow it: </span>
                      {t.development}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {names.length ? <p className="mt-2 text-xs text-muted">Evidence: {names.join(", ")}</p> : null}
            </li>
          );
        })}
      </ul>
      {profile.motivations.length || profile.developmentAreas.length ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {profile.motivations.length ? (
            <div>
              <p className="text-sm font-semibold text-espresso">What may motivate you</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-espresso-700">
                {profile.motivations.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {profile.developmentAreas.length ? (
            <div>
              <p className="text-sm font-semibold text-espresso">Areas to develop</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-espresso-700">
                {profile.developmentAreas.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
      <p className="mt-4 text-xs leading-relaxed text-muted">
        Scores come from the skills and experiences you&rsquo;ve shared, not from the work-preference check. They reflect
        the evidence so far, not a fixed personality, and this isn&rsquo;t a clinical or psychological test.
      </p>
    </div>
  );
}
