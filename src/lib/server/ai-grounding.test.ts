/**
 * Every generated text field, in all five AI features, through the real live path with a simulated
 * Anthropic client. Each test plants invented figures in every field of an otherwise valid reply and
 * checks what is saved: invented figures are gone, the person's own figures stay, plan durations, dates,
 * targets and SkillBridge's own counts stay, and a clean reply is saved unchanged.
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("PGLITE_DATA_DIR", "memory://");
vi.stubEnv("DATABASE_URL", "");
vi.stubEnv("SKILLBRIDGE_AI_MODE", "");
vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-simulated-live-key-for-tests");

const queue: unknown[] = [];
const fake = {
  beta: {
    messages: {
      parse: vi.fn(async () => {
        const next = queue.shift();
        if (!next) throw new Error("test queued no reply");
        return { stop_reason: "end_turn", parsed_output: next };
      }),
    },
  },
};
vi.mock("@/lib/ai/client", async (importOriginal) => ({ ...(await importOriginal<object>()), anthropic: () => fake }));

const { getDb, schema } = await import("@/lib/db");
const { eq } = await import("drizzle-orm");
const { tundeProfile } = await import("@/lib/demo/tunde");
const { collectSources } = await import("@/lib/skills/sources");
const { buildDemoAnalysis } = await import("@/lib/skills/demo");
const { buildDemoInsights } = await import("@/lib/insights/demo");
const { buildDemoCareers } = await import("@/lib/careers/demo");
const { buildDemoRoadmap } = await import("@/lib/roadmap/demo");
const { buildDemoProjects } = await import("@/lib/proof/demo");
const { discoveryInput, runSkillAnalysis } = await import("./skills-service");
const { insightsInput, runInsights } = await import("./insights-service");
const { careersInput, runCareers } = await import("./careers-service");
const { roadmapInput, runRoadmap } = await import("./roadmap-service");
const { projectsInput, runProjects } = await import("./proof-service");
const db = await getDb();

const ID = "99999999-9999-4999-8999-99999999aaaa";
const now = new Date().toISOString();
const row = async () => (await db.select().from(schema.profiles).where(eq(schema.profiles.id, ID)))[0];

/** Claims Tunde never made. Each is a full sentence so it can be planted in any field. */
const INVENTED = {
  customers: "You've already served 450 customers.",
  percent: "You increased sales by 35%.",
  experience: "You have 7 years of experience.",
  revenue: "You made 2 million naira in sales.",
  staff: "You've already trained 15 staff.",
  awards: "You've already won 11 awards.",
};
const INVENTED_FIGURES = ["450", "35%", "7 years", "2 million", "15 staff", "11 awards"];
const expectNoInvented = (value: unknown) => {
  const text = JSON.stringify(value);
  for (const f of INVENTED_FIGURES) expect(text).not.toContain(f);
};
/** Tunde did write these: "2 years" selling phones, "three small businesses", volunteering "2023 to now". */
const OWN = { years: "You've sold phones for 2 years.", businesses: "You've designed for three small businesses.", since: "Since 2023 you've helped run community events." };

beforeAll(async () => {
  const t = tundeProfile();
  await db.insert(schema.profiles).values({
    id: ID,
    createdAt: now,
    updatedAt: now,
    about: t.about,
    activities: t.activities,
    experience: t.experience,
    preferenceAnswers: t.preferenceAnswers,
    preferenceResult: t.preferenceResult,
  });
});
beforeEach(() => {
  queue.length = 0;
});

describe("skill discovery: every text field", () => {
  it("saves a clean reply unchanged", async () => {
    const reply = buildDemoAnalysis(collectSources(await discoveryInput(await row())));
    queue.push(reply);
    const saved = await runSkillAnalysis(await row(), { force: true });
    expect(saved.analysis.summary).toBe(reply.summary);
    for (const s of saved.analysis.skills) {
      const original = reply.skills.find((r) => r.name === s.name)!;
      expect(s.explanation).toBe(original.explanation);
      expect(s.nextStep).toBe(original.nextStep || null);
    }
  });

  it("removes invented figures from names, explanations, next steps, questions, skills to develop, uses and the summary", async () => {
    const reply = structuredClone(buildDemoAnalysis(collectSources(await discoveryInput(await row()))));
    const first = reply.skills[0];
    first.explanation = `${first.explanation} ${OWN.years} ${INVENTED.customers} ${INVENTED.percent}`;
    first.nextStep = `Practise for 2 hours a week. ${INVENTED.staff}`;
    first.transferable = true;
    first.transferableTo = `Retail and customer support. ${INVENTED.experience}`;
    reply.skills.push({ ...structuredClone(first), name: "Managed 40 staff" });
    reply.moreInfoRequests = [`${INVENTED.customers} How did you keep track?`, "How do you keep track of orders?"];
    reply.skillsToDevelop = [{ name: "Bookkeeping", reason: `Useful for growing a business. ${INVENTED.revenue}` }];
    reply.careerApplications = [{ title: "Retail", explanation: `Your selling fits shop work. ${INVENTED.awards}` }];
    reply.summary = `${reply.summary} ${INVENTED.experience}`;
    queue.push(reply);

    const saved = await runSkillAnalysis(await row(), { force: true });
    expectNoInvented(saved.analysis);
    const s = saved.analysis.skills.find((k) => k.name === first.name)!;
    expect(s.explanation).toContain(OWN.years); // the person's own figure stays
    expect(s.nextStep).toBe("Practise for 2 hours a week."); // a learning target stays
    expect(s.transferableTo).toBe("Retail and customer support.");
    expect(saved.analysis.skills.map((k) => k.name)).not.toContain("Managed 40 staff");
    // Only the invented sentence goes; the question itself stays.
    expect(saved.analysis.moreInfoRequests).toEqual(["How did you keep track?", "How do you keep track of orders?"]);
    expect(saved.analysis.skillsToDevelop).toEqual([{ name: "Bookkeeping", reason: "Useful for growing a business." }]);
    expect(saved.analysis.careerApplications).toEqual([{ title: "Retail", explanation: "Your selling fits shop work." }]);
    expect(saved.analysis.summary).toMatch(/found \d+ skills?/); // SkillBridge's own count stays
    expect(saved.removedClaims).toBeGreaterThanOrEqual(8);
    // Evidence checks and skill types are unchanged.
    for (const k of saved.analysis.skills) expect(k.evidence.length).toBeGreaterThan(0);
    expect(new Set(saved.analysis.skills.map((k) => k.type))).not.toContain(undefined);
  });
});

describe("skill insights: every text field", () => {
  it("removes invented figures from strengths, work style, directions, traits and the summary, and keeps own figures", async () => {
    const { input } = await insightsInput(await row());
    const clean = buildDemoInsights(input!);
    const reply = structuredClone(clean);
    reply.summary = `${reply.summary} ${OWN.since} ${INVENTED.customers}`;
    reply.strengths[0].explanation = INVENTED.percent; // nothing grounded left: falls back to the skills
    reply.strengths.push({ ...structuredClone(clean.strengths[0]), title: "Top 5% seller" });
    reply.workStyle[0].insight = `${reply.workStyle[0].insight} You scored 4.5 out of 5 on teamwork.`;
    const d = reply.directions[0];
    d.why = INVENTED.experience;
    d.styleFit = `${d.styleFit} ${INVENTED.awards}`;
    d.stageNote = `Try it for 2 weeks first. ${INVENTED.staff}`;
    const t = reply.traitProfile.traits[0];
    t.interpretation = `${t.interpretation} ${INVENTED.revenue}`;
    t.professionalUse = `Useful when meeting new customers. ${INVENTED.customers}`;
    t.development = `Practise for 1 hour a week. ${INVENTED.awards}`;
    reply.traitProfile.personalitySummary = "This is a scientifically validated personality result.";
    reply.traitProfile.motivations = [INVENTED.awards, "Helping people find what they need"];
    reply.traitProfile.developmentAreas = [`Pricing. ${INVENTED.percent}`];
    queue.push(reply);

    const saved = (await runInsights(await row(), { force: true })).insights;
    expectNoInvented(saved);
    expect(saved.summary).toContain(OWN.since);
    expect(saved.strengths[0].explanation).toMatch(/^Backed by your skills: /);
    expect(saved.strengths.map((s) => s.title)).not.toContain("Top 5% seller");
    expect(saved.workStyle[0].insight).not.toContain("4.5");
    const sd = saved.directions.find((x) => x.name === d.name)!;
    expect(sd.why).toMatch(/^Builds on your skills: /);
    expect(sd.styleFit).toBe(clean.directions[0].styleFit);
    expect(sd.stageNote).toBe("Try it for 2 weeks first.");
    const st = saved.traitProfile!.traits.find((x) => x.key === t.key)!;
    if (st.score !== null) expect(st.interpretation).toBe(clean.traitProfile.traits[0].interpretation);
    expect(st.professionalUse).toBe("Useful when meeting new customers.");
    expect(st.development).toBe("Practise for 1 hour a week.");
    expect(saved.traitProfile!.personalitySummary).not.toMatch(/scientific/i);
    expect(saved.traitProfile!.motivations).toEqual(["Helping people find what they need"]);
    expect(saved.traitProfile!.developmentAreas).toEqual(["Pricing."]);
  });

  it("saves a clean reply unchanged", async () => {
    const { input } = await insightsInput(await row());
    const reply = buildDemoInsights(input!);
    queue.push(reply);
    const saved = (await runInsights(await row(), { force: true })).insights;
    expect(saved.summary).toBe(reply.summary);
    expect(saved.strengths.map((s) => s.explanation)).toEqual(reply.strengths.slice(0, saved.strengths.length).map((s) => s.explanation));
    expect(saved.directions.map((s) => [s.why, s.styleFit, s.stageNote])).toEqual(
      reply.directions.slice(0, saved.directions.length).map((s) => [s.why, s.styleFit, s.stageNote]),
    );
  });
});

describe("career recommendations: every text field", () => {
  it("saves a clean reply unchanged", async () => {
    const reply = buildDemoCareers((await careersInput(await row())).input!);
    queue.push(reply);
    const saved = (await runCareers(await row(), { force: true })).careers;
    expect(saved.intro).toBe(reply.intro);
    for (const p of saved.paths) {
      const r = reply.paths.find((x) => x.title === p.title)!;
      expect([p.summary, p.whyFit, p.styleFit]).toEqual([r.summary, r.whyFit, r.styleFit]);
      expect(p.entryRoutes).toEqual(r.entryRoutes.slice(0, 4));
    }
  });

  it("removes invented figures from summaries, fit, matched skills, gaps, routes, duties, outlook and fit reasons", async () => {
    const clean = buildDemoCareers((await careersInput(await row())).input!);
    const reply = structuredClone(clean);
    reply.intro = `${reply.intro} ${INVENTED.experience}`;
    const p = reply.paths[0];
    p.summary = `${p.summary} ${INVENTED.customers}`;
    p.whyFit = INVENTED.percent; // nothing grounded left: falls back to the matched skills
    p.styleFit = `${p.styleFit} You rated teamwork 5 out of 5.`;
    p.matchedSkills[0].how = INVENTED.staff;
    if (p.gaps[0]) {
      p.gaps[0].why = `${p.gaps[0].why} ${INVENTED.awards}`;
      p.gaps[0].howToBuild = `Take a 4-week course. ${INVENTED.experience}`;
    }
    p.entryRoutes = [...p.entryRoutes.slice(0, 2), INVENTED.customers];
    p.responsibilities = [`Serve customers. ${INVENTED.customers}`];
    p.industries = ["Retail", INVENTED.awards];
    p.difficultyReason = `${p.difficultyReason} ${INVENTED.experience}`;
    p.opportunities.progression = `After a year you could lead a team. ${INVENTED.staff}`;
    p.opportunities.jobTitles = ["Sales assistant", "You've already closed 450 deals"];
    p.future.futureProofing = `Keep learning new tools. ${INVENTED.percent}`;
    p.future.lasting = ["Trust with customers", INVENTED.customers];
    p.fit.educationReason = INVENTED.experience;
    p.fit.opportunityReason = `Plenty of openings in 2026. ${INVENTED.revenue}`;
    reply.paths[1].whyFit = `${reply.paths[1].whyFit} ${OWN.businesses}`;
    queue.push(reply);

    const saved = (await runCareers(await row(), { force: true })).careers;
    expectNoInvented(saved);
    expect(saved.intro).toBe(clean.intro);
    const sp = saved.paths.find((x) => x.title === p.title)!;
    expect(sp.summary).toBe(clean.paths[0].summary);
    expect(sp.whyFit).toMatch(/^This builds on your skills: /);
    expect(sp.styleFit).toBe(clean.paths[0].styleFit);
    expect(sp.matchedSkills[0].how).toBe("Used directly in this work.");
    if (p.gaps[0] && sp.gaps[0]) expect(sp.gaps[0].howToBuild).toBe("Take a 4-week course."); // a duration stays
    expect(sp.entryRoutes).toEqual(clean.paths[0].entryRoutes.slice(0, 2));
    expect(sp.responsibilities).toEqual(["Serve customers."]);
    expect(sp.industries).toEqual(["Retail"]);
    expect(sp.opportunities?.progression).toBe("After a year you could lead a team.");
    expect(sp.opportunities?.jobTitles).toEqual(["Sales assistant"]);
    expect(sp.future?.futureProofing).toBe("Keep learning new tools.");
    expect(sp.future?.lasting).toEqual(["Trust with customers"]);
    const second = saved.paths.find((x) => x.title === reply.paths[1].title);
    if (second) expect(second.whyFit).toContain(OWN.businesses); // the person's own figure stays
  });
});

describe("roadmap generation: every text field", () => {
  const pathId = async () => ((await db.select().from(schema.analyses).where(eq(schema.analyses.kind, "careers")))[0].data as { careers: { paths: { id: string }[] } }).careers.paths[0].id;

  it("saves a clean reply unchanged, with every duration, day and task number", async () => {
    const id = await pathId();
    const reply = buildDemoRoadmap((await roadmapInput(await row(), id, 4))!);
    queue.push(reply);
    const saved = (await runRoadmap(await row(), { pathId: id, hoursPerWeek: 4, force: true })).roadmap;
    expect(saved.intro).toBe(reply.intro);
    for (const phase of saved.phases) {
      const r = reply.phases.find((x) => x.phase === phase.phase)!;
      expect([phase.goal, phase.milestone]).toEqual([r.goal, r.milestone]);
      expect(phase.successIndicators).toEqual(r.successIndicators.slice(0, 3));
      for (const w of phase.weeks) {
        const rw = r.weeks.find((x) => x.week === w.week)!;
        expect(w.focus).toBe(rw.focus);
        for (const [i, task] of w.tasks.entries()) {
          expect([task.title, task.detail, task.output, task.hours]).toEqual([rw.tasks[i].title, rw.tasks[i].detail, rw.tasks[i].output, rw.tasks[i].hours]);
        }
      }
    }
    expect(JSON.stringify(saved)).toMatch(/By day 30/);
  });

  it("removes invented figures from the intro, goals, milestones, indicators, weeks and tasks", async () => {
    const id = await pathId();
    const clean = buildDemoRoadmap((await roadmapInput(await row(), id, 4))!);
    const reply = structuredClone(clean);
    reply.intro = `${reply.intro} ${INVENTED.customers}`;
    const learn = reply.phases.find((x) => x.phase === "learn")!;
    learn.goal = INVENTED.experience; // nothing grounded left: a safe fallback
    learn.milestone = `${learn.milestone} ${INVENTED.awards}`;
    learn.successIndicators = [...learn.successIndicators.slice(0, 1), INVENTED.percent];
    learn.weeks[0].focus = `${learn.weeks[0].focus}. ${INVENTED.staff}`;
    const task = learn.weeks[0].tasks[0];
    task.detail = `${task.detail} ${INVENTED.awards}`;
    task.output = `${task.output}. ${INVENTED.customers}`;
    queue.push(reply);

    // (Pay figures such as "naira" are removed with their whole item by the existing pay rule, tested elsewhere.)
    const saved = (await runRoadmap(await row(), { pathId: id, hoursPerWeek: 4, force: true })).roadmap;
    expectNoInvented(saved);
    const cleanLearn = clean.phases.find((x) => x.phase === "learn")!;
    const sl = saved.phases.find((x) => x.phase === "learn")!;
    expect(saved.intro).toBe(clean.intro); // "about 4 hours a week" stays
    expect(sl.goal).toBe("Learn the basics of the skills this path needs.");
    expect(sl.milestone).toBe(cleanLearn.milestone);
    expect(sl.successIndicators).toEqual(cleanLearn.successIndicators.slice(0, 1));
    expect(sl.weeks[0].focus).toBe(`${cleanLearn.weeks[0].focus}.`);
    expect([sl.weeks[0].tasks[0].detail, sl.weeks[0].tasks[0].output]).toEqual([cleanLearn.weeks[0].tasks[0].detail, `${cleanLearn.weeks[0].tasks[0].output}.`]);
    expect(sl.weeks[0].tasks.map((t) => t.hours)).toEqual(cleanLearn.weeks[0].tasks.map((t) => t.hours));
    expect(saved.phases.flatMap((x) => x.weeks.map((w) => w.week))).toEqual(clean.phases.flatMap((x) => x.weeks.map((w) => w.week)));
  });
});

describe("proof-of-work recommendations: every text field", () => {
  it("saves a clean reply unchanged, with every requirement", async () => {
    const { input } = (await projectsInput(await row()))!;
    const reply = buildDemoProjects(input);
    queue.push(reply);
    const saved = (await runProjects(await row(), { force: true })).projects;
    expect(saved.intro).toBe(reply.intro);
    for (const p of saved.projects) {
      const r = reply.projects.find((x) => x.title === p.title)!;
      expect([p.summary, p.steps, p.deliverables, p.evidence, p.showEmployers]).toEqual([r.summary, r.steps, r.deliverables, r.evidence, r.showEmployers]);
    }
  });

  it("removes invented figures from the intro, summaries, steps, deliverables, evidence, tools and pitch", async () => {
    const { input } = (await projectsInput(await row()))!;
    const clean = buildDemoProjects(input);
    const reply = structuredClone(clean);
    reply.intro = `${reply.intro} ${INVENTED.customers}`;
    const p = reply.projects[0];
    p.summary = `${p.summary} ${INVENTED.experience}`;
    p.steps = [...p.steps.slice(0, 3).map((s, i) => (i === 0 ? `${s} ${INVENTED.percent}` : s)), `Make 3 flyers for the business. ${INVENTED.awards}`];
    p.deliverables = [...p.deliverables, INVENTED.revenue];
    p.evidence = [...p.evidence, INVENTED.staff];
    p.tools = [...p.tools, INVENTED.customers];
    p.showEmployers = `${p.showEmployers} ${INVENTED.awards}`;
    queue.push(reply);

    const saved = (await runProjects(await row(), { force: true })).projects;
    expectNoInvented(saved);
    const sp = saved.projects.find((x) => x.title === p.title)!;
    expect(saved.intro).toBe(clean.intro);
    expect(sp.summary).toBe(clean.projects[0].summary);
    expect(sp.steps).toEqual([...clean.projects[0].steps.slice(0, 3), "Make 3 flyers for the business."]); // a requirement stays
    expect(sp.deliverables).toEqual(clean.projects[0].deliverables);
    expect(sp.evidence).toEqual(clean.projects[0].evidence.slice(0, 4));
    expect(sp.showEmployers).toBe(clean.projects[0].showEmployers);
  });
});

describe("invalid replies are not saved", () => {
  it("keeps the previous result when nothing grounded is left", async () => {
    const before = await db.select().from(schema.analyses).where(eq(schema.analyses.profileId, ID));
    const empty = { ...buildDemoAnalysis(collectSources(await discoveryInput(await row()))), skills: [] };
    queue.push(empty, empty);
    await expect(runSkillAnalysis(await row(), { force: true })).rejects.toMatchObject({ status: 422 });
    expect((await db.select().from(schema.analyses).where(eq(schema.analyses.profileId, ID))).length).toBe(before.length);
  });
});
