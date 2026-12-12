import type { About } from "@/lib/about/schema";
import { getActivity } from "@/lib/activities/catalog";
import type { ActivityAnswers } from "@/lib/activities/schema";
import { experienceReadiness, type Experience, type ReadinessProblem } from "@/lib/experience/schema";

/**
 * Whether there is enough to analyse: at least one selected activity or written story,
 * a note for "Other activities", complete stories, and at least one career interest.
 */
export function discoveryReadiness(experience: Experience, activities: ActivityAnswers, about: About): { ready: boolean; problems: ReadinessProblem[] } {
  const story = experienceReadiness(experience);
  const problems: ReadinessProblem[] = [...story.problems];

  if (activities.selected.includes("other") && !activities.notes.other?.trim()) {
    problems.push({ section: "activities", message: "Tell us briefly about your other activities, or untick that card." });
  }

  const hasActivity = activities.selected.some((id) => id !== "other" || activities.notes.other?.trim());
  if (!hasActivity && story.described === 0) {
    problems.unshift({ section: "overall", message: "Pick at least one activity you've done, or add a story in your own words." });
  }

  if (experience.careerInterests.areas.length === 0 && experience.careerInterests.notes.length === 0) {
    problems.push({ section: "careerInterests", message: "Pick at least one career area that interests you." });
  }

  if (!about.ageBand) problems.push({ section: "about", message: "Tell us your age range." });

  return { ready: problems.length === 0, problems };
}

export function activityCount(activities: ActivityAnswers): number {
  return activities.selected.filter((id) => getActivity(id)).length;
}
