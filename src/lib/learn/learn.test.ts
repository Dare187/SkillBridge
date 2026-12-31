import { describe, expect, it } from "vitest";
import { skillPaths } from "./catalogue";
import { currentStep, planDays } from "./plan";
import { minutesOptions } from "./schema";
import { clock, videoLink } from "./video-link";
import { stepsWithParts } from "./videos";
import { trackForCareer, tracks, trackSkills } from "./tracks";

describe("planDays", () => {
  it("shares days between short steps and spreads long ones", () => {
    const { days, total } = planDays([{ minutes: 20 }, { minutes: 40 }, { minutes: 30 }, { minutes: 150 }], 60);
    expect(days).toEqual([{ from: 1, to: 1 }, { from: 1, to: 1 }, { from: 2, to: 2 }, { from: 3, to: 5 }]);
    expect(total).toBe(5);
  });
  it("doesn't add an empty day after an exact fit", () => {
    expect(planDays([{ minutes: 120 }, { minutes: 60 }], 60)).toEqual({ days: [{ from: 1, to: 2 }, { from: 3, to: 3 }], total: 3 });
    expect(planDays([], 60).total).toBe(0);
  });
});

describe("skill paths", () => {
  it("take different numbers of days, and fewer with more time each day", () => {
    const at = (m: number) => skillPaths.map((p) => planDays(p.steps, m).total);
    expect(new Set(at(60)).size).toBeGreaterThan(3);
    for (const p of skillPaths) {
      const [a, b, c] = minutesOptions.map((m) => planDays(p.steps, m).total);
      expect(a).toBeGreaterThan(b);
      expect(b).toBeGreaterThan(c);
    }
  });
  it("have unique ids, https links from known providers and answerable questions", () => {
    const hosts = ["www.canva.com", "support.google.com", "developer.mozilla.org", "www.youtube.com", "sheets.google.com", "docs.github.com", "github.com", "www.py4e.com", "www.python.org", "sqlbolt.com", "academy.hubspot.com", "developers.google.com", "docs.google.com", "calendar.google.com", "www.capcut.com", "www.google.com", "help.figma.com", "www.figma.com", "nodejs.org", "react.dev", "docs.expo.dev", "expo.dev", "www.netacad.com", "www.cisa.gov", "owasp.org"];
    expect(new Set(skillPaths.map((p) => p.id)).size).toBe(skillPaths.length);
    for (const p of skillPaths) {
      expect(new Set(p.steps.map((s) => s.id)).size).toBe(p.steps.length);
      for (const url of [p.app.url, ...p.steps.map((s) => s.resource.url)]) {
        expect(new URL(url).protocol).toBe("https:");
        expect(hosts).toContain(new URL(url).hostname);
      }
      for (const s of p.steps) expect(s.check.options[s.check.answer]).toBeTruthy();
    }
  });
  it("finds the first step without proof", () => {
    expect(currentStep([{ id: "a" }, { id: "b" }], { a: 1 })?.id).toBe("b");
    expect(currentStep([{ id: "a" }], { a: 1 })).toBeNull();
  });
});

describe("skill sets", () => {
  it("use real skill paths and don't all take the same time", () => {
    const days = tracks.map((t) => {
      const skills = trackSkills(t);
      expect(skills.every(Boolean)).toBe(true);
      return planDays(skills.flatMap((s) => s.steps), 60).total;
    });
    expect(new Set(days).size).toBeGreaterThan(tracks.length / 2);
  });
  it("match careers, and admit when there is no roadmap", () => {
    expect(trackForCareer("Junior web developer")?.id).toBe("web-development");
    expect(trackForCareer("Social media manager")?.id).toBe("social-media-management");
    expect(trackForCareer("Digital marketing specialist")?.id).toBe("digital-marketing");
    expect(trackForCareer("Graphic designer")?.id).toBe("graphic-design");
    expect(trackForCareer("Video editor")?.id).toBe("video-editing");
    expect(trackForCareer("Content writer")?.id).toBe("content-writing");
    expect(trackForCareer("Administrative assistant")?.id).toBe("virtual-assistance");
    expect(trackForCareer("Bookkeeping assistant")?.id).toBe("data-analysis");
    expect(trackForCareer("UI/UX designer")?.id).toBe("ui-ux-design");
    expect(trackForCareer("Web designer")?.id).toBe("ui-ux-design");
    expect(trackForCareer("Backend developer")?.id).toBe("backend-development");
    expect(trackForCareer("Back-end engineer")?.id).toBe("backend-development");
    expect(trackForCareer("Mobile app developer")?.id).toBe("mobile-app-development");
    expect(trackForCareer("Cybersecurity analyst")?.id).toBe("cybersecurity-basics");
    expect(trackForCareer("IT support technician")?.id).toBe("it-support");
    expect(trackForCareer("Python developer")?.id).toBe("python-programming");
    expect(trackForCareer("Event coordinator assistant")).toBeNull();
    expect(trackForCareer("Sales assistant")).toBeNull();
  });
  it("don't put the right answer first most of the time", () => {
    const steps = skillPaths.flatMap((p) => p.steps);
    expect(steps.filter((s) => s.check.answer === 0).length / steps.length).toBeLessThan(0.5);
  });
});

describe("videos", () => {
  it("are on YouTube, with a title and channel, for every step", () => {
    for (const p of skillPaths) {
      for (const s of p.steps) {
        const watching = [...(s.videos ?? []), ...(s.resource.kind === "video" ? [s.resource] : [])];
        expect(watching.length, `${p.id}/${s.id}`).toBeGreaterThan(0);
        expect(new Set(watching.map((v) => v.url)).size).toBe(watching.length);
        for (const v of s.videos ?? []) {
          expect(v.url).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
          expect(v.title.length).toBeGreaterThan(3);
          expect(v.channel.length).toBeGreaterThan(1);
        }
      }
    }
  });

  it("only point at steps that exist", () => {
    const steps = skillPaths.flatMap((p) => p.steps.map((s) => `${p.id}/${s.id}`));
    for (const step of stepsWithParts) expect(steps).toContain(step);
  });

  it("open at the part that teaches the step", () => {
    const v = { title: "t", channel: "c", url: "https://www.youtube.com/watch?v=abcdefghijk" };
    expect(videoLink(v)).toBe(v.url);
    expect(videoLink({ ...v, start: 90 })).toBe(`${v.url}&t=90s`);
    expect([clock(65), clock(3725)]).toEqual(["1:05", "1:02:05"]);
  });
});
