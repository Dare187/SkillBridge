import { cn } from "@/lib/cn";
import { minutesOptions, STANDARD_MINUTES, type MinutesPerDay } from "@/lib/learn/schema";

const labels: Record<MinutesPerDay, string> = { 30: "30 minutes", 60: "1 hour", 120: "2 hours" };

/** Daily time, with the days each choice takes. */
export function TimePicker({ value, days, disabled, onChange }: { value: MinutesPerDay; days: Record<MinutesPerDay, number>; disabled?: boolean; onChange: (m: MinutesPerDay) => void }) {
  return (
    <fieldset disabled={disabled}>
      <legend className="font-semibold text-espresso">Time you have each day</legend>
      <div className="mt-3 space-y-2">
        {minutesOptions.map((m) => (
          <label key={m} className={cn("flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] border px-4 py-2 text-sm", value === m ? "border-terracotta bg-terracotta-50" : "border-line bg-paper")}>
            <span className="flex items-center gap-2">
              <input type="radio" name="minutes" value={m} checked={value === m} onChange={() => onChange(m)} className="accent-terracotta" />
              <span>
                {labels[m]}
                {m === STANDARD_MINUTES ? <span className="block text-xs text-muted">Recommended</span> : null}
              </span>
            </span>
            <span className="text-muted">{days[m]} days</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
