import { phaseInfo, type StoredRoadmap } from "@/lib/roadmap/schema";

const unique = (items: string[], max: number) => [...new Set(items)].slice(0, max);

/** The roadmap as one table: Period | Focus | Activities | Deliverables | Success indicators. */
export function RoadmapTable({ roadmap }: { roadmap: StoredRoadmap["roadmap"] }) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-paper">
      <table data-testid="roadmap-table" className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-ivory text-espresso">
          <tr>
            {["Period", "Focus", "Activities", "Deliverables", "Success indicators"].map((h) => (
              <th key={h} scope="col" className="label-caps px-4 py-3 font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="align-top text-espresso-700">
          {roadmap.phases.map((phase) => {
            const tasks = phase.weeks.flatMap((w) => w.tasks);
            const deliverables = unique(
              tasks.filter((t) => t.kind === "build" || t.kind === "share" || t.kind === "apply").map((t) => t.output),
              4,
            );
            return (
              <tr key={phase.phase} className="border-t border-line">
                <th scope="row" className="px-4 py-4 font-semibold whitespace-nowrap text-espresso">
                  {phaseInfo[phase.phase].days}
                  <span className="block text-xs font-normal text-muted">{phaseInfo[phase.phase].label}</span>
                </th>
                <td className="px-4 py-4">{phase.goal}</td>
                <td className="px-4 py-4">
                  <ul className="list-disc space-y-1 pl-4">
                    {unique(tasks.map((t) => t.title), 5).map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </td>
                <td className="px-4 py-4">
                  <ul className="list-disc space-y-1 pl-4">
                    {(deliverables.length ? deliverables : [phase.milestone]).map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </td>
                <td className="px-4 py-4">
                  {phase.successIndicators.length ? (
                    <ul className="list-disc space-y-1 pl-4">
                      {phase.successIndicators.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  ) : (
                    phase.milestone
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
