import { describe, expect, it } from "vitest";
import { buildDemoCareers } from "@/lib/careers/demo";
import type { CareersInput } from "@/lib/careers/schema";
import { buildDemoAnalysis } from "./demo";
import { nameFromSentence } from "./own-words";
import type { EvidenceSource } from "./sources";
import { validateSkillAnalysis } from "./validate";

const typed = (text: string): EvidenceSource[] => [{ id: "own:hobbies", kind: "note", label: "Hobbies: in your own words", text, concrete: false }];
const analyse = (text: string) => validateSkillAnalysis(buildDemoAnalysis(typed(text)), typed(text))?.analysis;
const names = (text: string) => analyse(text)?.skills.map((s) => s.name) ?? [];

describe("skills from what people type themselves", () => {
  it.each([
    ["I bake cakes and small chops for birthdays", "Baking"],
    ["I sew clothes for people in my area", "Tailoring and fashion design"],
    ["I do barbing", "Barbing"],
    ["I play keyboard in church", "Music performance"],
    ["I raise chickens", "Farming and animal care"],
    ["I do POS business", "Mobile money and POS services"],
    ["I build backend systems with MongoDB", "Backend development"],
    ["I do engineering drawing", "Technical and engineering drawing"],
    ["I take care of my grandmother", "Caring for people"],
    ["I weave rugs for my neighbours", "Weaving rugs"],
    ["I do ushering at weddings", "Ushering"],
    ["I help my dad in his shop", "Shop and market work"],
    ["I do laundry for people", "Cleaning and laundry"],
    ["I know how to assemble tents", "Assembling tents"],
  ])("%s → %s", (text, skill) => {
    const found = analyse(text)!.skills;
    expect(found[0].name).toBe(skill);
    // Typed words alone are never shown as demonstrated.
    expect(found[0].type).toBe("self-reported");
  });

  it("finds several skills in one answer", () => {
    expect(names("I sew clothes, braid hair and bake. I also repair phones.")).toEqual(expect.arrayContaining(["Tailoring and fashion design", "Hairdressing", "Baking", "Phone and computer repair"]));
  });

  it("doesn't count what they can't do or only want to do", () => {
    expect(names("I can’t sew but I bake cakes")).toEqual(["Baking"]);
    expect(names("I want to learn baking")).toEqual([]);
    expect(names("I've never fixed a phone")).toEqual([]);
  });

  it("isn't fooled by words that mean something else", () => {
    expect(names("I am a makeup artist")).toEqual(["Makeup and beauty"]);
    expect(names("I delivered a speech")).not.toContain("Driving and delivery");
    expect(names("I promote unity in my hostel")).not.toContain("Game development and design");
  });

  it("asks about a sentence it can't name", () => {
    expect(nameFromSentence("I was there")).toBeNull();
    expect(nameFromSentence("I help people with errands")).toBeNull();
    expect(nameFromSentence("I walked to 3 markets")).toBeNull();
    const raw = buildDemoAnalysis(typed("I bake. Sundays at the big hall"));
    expect(raw.moreInfoRequests[0]).toContain("Sundays at the big hall");
  });

  it("never says a craft is used in unrelated work, but offers running a business with it", () => {
    const careers = (text: string) =>
      buildDemoCareers({ skills: analyse(text)!.skills, preferences: { dimensions: [] }, interests: { areas: [], notes: "" }, ageBand: "18-24" } as unknown as CareersInput).paths;
    for (const text of ["I sew clothes", "I repair phones", "I weave rugs"]) {
      const paths = careers(text);
      expect(paths.map((p) => p.title), text).toEqual(["Small business owner"]);
      expect(paths[0].gaps.map((g) => g.name)).not.toContain("Something to offer");
    }
    expect(careers("I build backend systems with MongoDB")[0].title).toBe("Junior web developer");
  });
});
