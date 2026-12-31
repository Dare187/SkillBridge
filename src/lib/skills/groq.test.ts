import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyAbout } from "@/lib/about/schema";
import { skillsEngine } from "@/lib/server/skills-service";
import { groqSkillAnalysis, sourcesToSend, withoutContacts } from "./groq";
import type { EvidenceSource } from "./sources";

const src = (id: string, kind: EvidenceSource["kind"], text: string): EvidenceSource => ({ id, kind, label: id, text, concrete: kind === "entry" });
const typed = src("own:hobbies", "note", "I dey sew cloth for people for my area");
const about = { name: "Ada Obi", ageBand: "18-24" };

const skill = (name: string, quote: string, source = "s1") => ({ name, category: "Creative", type: "self-reported", explanation: "You make clothes for people, which takes care.", level: "beginner", application: "independent", evidence: [{ source, quote }], nextStep: "Photograph one finished piece.", hidden: false, transferableTo: "" });
const answer = (...skills: unknown[]) => ({ summary: "You make things people use.", skills, questions: [], skillsToDevelop: [], careerApplications: [] });
const ok = (content: unknown) => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }));

describe("Groq skill reading", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubEnv("GROQ_API_KEY", "gsk_test_key");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubGlobal("fetch", fetchMock.mockReset());
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns skills backed by the person's own words", async () => {
    fetchMock.mockResolvedValue(ok(answer(skill("Tailoring", "I dey sew cloth"))));
    const r = await groqSkillAnalysis([typed], about);
    expect(r!.analysis.skills[0]).toMatchObject({ name: "Tailoring", type: "self-reported", evidence: [{ sourceId: "own:hobbies", quote: "I dey sew cloth" }] });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.response_format.json_schema.strict).toBe(true);
    // Strict mode needs every object closed and every field required.
    const check = (n: Record<string, unknown>) => {
      if (n.type === "object") {
        expect(n.additionalProperties).toBe(false);
        expect(n.required).toEqual(Object.keys(n.properties as object));
        Object.values(n.properties as Record<string, Record<string, unknown>>).forEach(check);
      }
      if (n.type === "array") check(n.items as Record<string, unknown>);
    };
    check(body.response_format.json_schema.schema);
    // Question plus answer allowance has to fit the free plan's 8,000 tokens a minute (about 4 characters a token).
    expect(JSON.stringify(body).length / 4 + 2_000 + body.max_completion_tokens).toBeLessThan(8_000);
  });

  it("drops skills whose quotes the person never wrote", async () => {
    fetchMock.mockResolvedValue(ok(answer(skill("Tailoring", "I dey sew cloth"), skill("Accounting", "I keep the books"))));
    expect((await groqSkillAnalysis([typed], about))!.analysis.skills.map((s) => s.name)).toEqual(["Tailoring"]);
  });

  it("tries the next model when one is busy or answers badly, then gives up quietly", async () => {
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 429 })).mockResolvedValueOnce(ok(answer(skill("Tailoring", "I dey sew cloth"))));
    expect(await groqSkillAnalysis([typed], about)).not.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    fetchMock.mockReset().mockResolvedValueOnce(ok("nonsense")).mockRejectedValueOnce(new Error("offline"));
    expect(await groqSkillAnalysis([typed], about)).toBeNull();
    fetchMock.mockReset().mockResolvedValue(new Response("{}", { status: 401 }));
    expect(await groqSkillAnalysis([typed], about)).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("leaves out contact details, links, images and connected accounts", () => {
    expect(withoutContacts("I'm Ada Obi, call 0803 123 4567 or +234-803-123-4567, ada@x.com, https://x.com/ada. Worked 2019 - 2023.", "Ada Obi")).toBe("I'm [name] [name], call [number] or [number], [email], [link] Worked 2019 - 2023.");
    const sent = sourcesToSend([src("image:1", "image", ""), src("link:1", "link", "Instagram: https://x"), src("account:youtube:1", "account", "My video"), src("doc:1", "document", "x".repeat(9_000)), typed]);
    expect(sent.map((s) => s.kind)).toEqual(["note", "document"]);
    expect(sent.reduce((n, s) => n + s.text.length, 0)).toBeLessThanOrEqual(8_000);
  });

  it("isn't used for under-18s without a guardian, the demo profile, or without a key", () => {
    const person = (over: object) => skillsEngine({ ...emptyAbout(), ...over });
    expect(person({ ageBand: "18-24" })).toBe("groq");
    expect(person({ ageBand: "16-17" })).toBe("rules");
    expect(person({ ageBand: "16-17", guardianConsent: { guardianName: "Mum", confirmed: true } })).toBe("groq");
    expect(person({ ageBand: "18-24", demo: true })).toBe("rules");
    vi.stubEnv("GROQ_API_KEY", "");
    expect(person({ ageBand: "18-24" })).toBe("rules");
  });
});
