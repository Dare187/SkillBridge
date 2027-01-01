import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyAbout } from "@/lib/about/schema";
import { skillsEngine } from "@/lib/server/skills-service";
import { cloudflareSkillAnalysis, readAnswer, sourcesToSend, withoutContacts } from "./cloudflare";
import type { EvidenceSource } from "./sources";

const src = (id: string, kind: EvidenceSource["kind"], text: string): EvidenceSource => ({ id, kind, label: id, text, concrete: kind === "entry" });
const typed = src("own:hobbies", "note", "I dey sew cloth for people for my area");
const about = { name: "Ada Obi", ageBand: "18-24" };

const skill = (name: string, quote: string, source = "s1") => ({ name, category: "Creative", type: "self-reported", explanation: "You make clothes for people, which takes care.", level: "beginner", application: "independent", evidence: [{ source, quote }], nextStep: "Photograph one finished piece.", hidden: false, transferableTo: "" });
const answer = (...skills: unknown[]) => ({ summary: "You make things people use.", skills, questions: [], skillsToDevelop: [], careerApplications: [] });
const ok = (content: unknown) => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }));

const ACCOUNT = "0123456789abcdef0123456789abcdef";
const status = (n: number) => new Response("{}", { status: n });

describe("Cloudflare skill reading", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", ACCOUNT);
    vi.stubEnv("CLOUDFLARE_AI_TOKEN", "test-token");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubGlobal("fetch", fetchMock.mockReset());
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const good = () => ok(answer(skill("Tailoring", "I dey sew cloth")));

  it("returns skills backed by the person's own words", async () => {
    fetchMock.mockResolvedValue(good());
    const r = await cloudflareSkillAnalysis([typed], about);
    expect(r.value!.analysis.skills[0]).toMatchObject({ name: "Tailoring", type: "self-reported", evidence: [{ sourceId: "own:hobbies", quote: "I dey sew cloth" }] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/v1/chat/completions`);
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({ model: "@cf/openai/gpt-oss-120b", max_tokens: 4_000 });
    expect(body.messages[0].content).toContain('"skillsToDevelop"');
  });

  it("drops skills whose quotes the person never wrote", async () => {
    fetchMock.mockResolvedValue(ok(answer(skill("Tailoring", "I dey sew cloth"), skill("Accounting", "I keep the books"))));
    expect((await cloudflareSkillAnalysis([typed], about)).value!.analysis.skills.map((s) => s.name)).toEqual(["Tailoring"]);
  });

  it("copes with a code fence, missing fields and one broken skill", async () => {
    const content = `Here you go:\n\`\`\`json\n${JSON.stringify({ skills: [{ name: "Tailoring", category: "Creative", level: "expert", evidence: [{ source: "s1", quote: "I dey sew cloth" }] }, { name: "?" }] })}\n\`\`\``;
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content } }] })));
    expect((await cloudflareSkillAnalysis([typed], about)).value!.analysis.skills).toMatchObject([{ name: "Tailoring", level: "beginner", type: "self-reported" }]);
    expect(readAnswer({ skills: [] })).toBeNull();
    expect(readAnswer(null)).toBeNull();
  });

  it("asks again more simply when a setting is refused, and tries the next model when one is busy", async () => {
    fetchMock.mockResolvedValueOnce(status(400)).mockResolvedValueOnce(good());
    expect((await cloudflareSkillAnalysis([typed], about)).value).not.toBeNull();
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).not.toHaveProperty("response_format");
    fetchMock.mockReset().mockResolvedValueOnce(status(429)).mockResolvedValueOnce(good());
    expect((await cloudflareSkillAnalysis([typed], about)).value).not.toBeNull();
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).model).toBe("@cf/openai/gpt-oss-20b");
  });

  it("says why there was no answer, without throwing", async () => {
    const code = async () => (await cloudflareSkillAnalysis([typed], about)).code;
    fetchMock.mockResolvedValue(status(401));
    expect(await code()).toBe("401");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fetchMock.mockReset().mockImplementation(async () => status(429));
    expect(await code()).toBe("429");
    fetchMock.mockReset().mockImplementation(async () => ok("nonsense"));
    expect(await code()).toBe("answer");
    fetchMock.mockReset().mockRejectedValue(new Error("offline"));
    expect(await code()).toBe("network");
    // The two values pasted the wrong way round.
    fetchMock.mockReset();
    vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", "a-token-not-an-id");
    expect(await code()).toBe("account-id");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("leaves out contact details, links, images and connected accounts", () => {
    expect(withoutContacts("I'm Ada Obi, call 0803 123 4567 or +234-803-123-4567, ada@x.com, https://x.com/ada. Worked 2019 - 2023.", "Ada Obi")).toBe("I'm [name] [name], call [number] or [number], [email], [link] Worked 2019 - 2023.");
    const sent = sourcesToSend([src("image:1", "image", ""), src("link:1", "link", "Instagram: https://x"), src("account:youtube:1", "account", "My video"), src("doc:1", "document", "x".repeat(9_000)), typed]);
    expect(sent.map((s) => s.kind)).toEqual(["note", "document"]);
    expect(sent.reduce((n, s) => n + s.text.length, 0)).toBeLessThanOrEqual(8_000);
  });

  it("is only used for adults, never the demo profile, and only when set up", () => {
    const person = (over: object) => skillsEngine({ ...emptyAbout(), ...over });
    expect(person({ ageBand: "18-24" })).toBe("cloudflare");
    expect(person({ ageBand: null })).toBe("rules");
    expect(person({ ageBand: "16-17", guardianConsent: { guardianName: "Mum", confirmed: true } })).toBe("rules");
    expect(person({ ageBand: "18-24", demo: true })).toBe("rules");
    vi.stubEnv("CLOUDFLARE_AI_TOKEN", "");
    expect(person({ ageBand: "18-24" })).toBe("rules");
  });
});
