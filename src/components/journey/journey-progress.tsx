import { journeySteps } from "@/lib/journey";
import { cn } from "@/lib/cn";

/** Compact progress indicator for the user journey. */
export function JourneyProgress({ current }: { current: (typeof journeySteps)[number]["slug"] }) {
  const index = journeySteps.findIndex((s) => s.slug === current);
  return (
    <nav aria-label="Your progress" className="mb-8">
      <p className="text-sm font-medium text-brand-700">
        Step {index + 1} of {journeySteps.length}: {journeySteps[index].title}
      </p>
      <ol className="mt-3 flex gap-1.5">
        {journeySteps.map((step, i) => (
          <li
            key={step.slug}
            className={cn("h-1.5 flex-1 rounded-full", i < index ? "bg-brand-600" : i === index ? "bg-brand-500" : "bg-navy-100")}
            aria-current={i === index ? "step" : undefined}
          >
            <span className="sr-only">{step.title}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
