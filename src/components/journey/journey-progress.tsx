import { journeySteps } from "@/lib/journey";
import { cn } from "@/lib/cn";

/** Progress through Discover: sage for completed steps, terracotta for the current one. */
export function JourneyProgress({ current }: { current: (typeof journeySteps)[number]["slug"] }) {
  const index = journeySteps.findIndex((s) => s.slug === current);
  return (
    <nav aria-label="Your progress" className="mb-10">
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <p className="font-semibold text-terracotta-700">
          Discover: step {index + 1} of {journeySteps.length}
        </p>
        <p className="hidden text-muted sm:block">{journeySteps[index].title}</p>
      </div>
      <ol className="mt-3 flex gap-1.5">
        {journeySteps.map((step, i) => (
          <li
            key={step.slug}
            className={cn("h-1 flex-1 rounded-full", i < index ? "bg-sage" : i === index ? "bg-terracotta" : "bg-beige")}
            aria-current={i === index ? "step" : undefined}
          >
            <span className="sr-only">
              {step.title}
              {i < index ? " (done)" : ""}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
