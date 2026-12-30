// Opens every lesson, app and video link in the skill paths and reports the ones that no longer work.
//   npm run check-links
// Runs every week on GitHub (.github/workflows/check-links.yml). Exits with 1 when a link is broken.
import { skillPaths } from "../src/lib/learn/catalogue";

type Result = { url: string; where: string; status: "ok" | "broken" | "unsure"; detail: string };

const uses = new Map<string, { where: string; title?: string; channel?: string }>();
const add = (url: string, where: string, video?: { title: string; channel: string }) => {
  if (!uses.has(url)) uses.set(url, { where, ...video });
};
for (const p of skillPaths) {
  add(p.app.url, `${p.id} (app)`);
  for (const s of p.steps) {
    add(s.resource.url, `${p.id}/${s.id}`);
    for (const v of s.videos ?? []) add(v.url, `${p.id} (video)`, v);
  }
}

const isYouTube = (url: string) => new URL(url).hostname === "www.youtube.com";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(url: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(20_000),
        headers: { "User-Agent": "Mozilla/5.0 (compatible; SkillBridgeLinkCheck/1.0)", "Accept-Language": "en" },
      });
      if (res.status < 500 || attempt === 3) return res;
    } catch (e) {
      if (attempt === 3) throw e;
    }
    await wait(2000 * attempt);
  }
}

async function check(url: string, use: { where: string; title?: string; channel?: string }): Promise<Result> {
  const result = (status: Result["status"], detail: string): Result => ({ url, where: use.where, status, detail });
  try {
    if (isYouTube(url)) {
      // YouTube shows a normal page for deleted videos, so ask its embed service, which also gives the title.
      const res = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`);
      if ([400, 401, 403, 404].includes(res.status)) return result("broken", `video not available (${res.status})`);
      if (!res.ok) return result("unsure", `YouTube answered ${res.status}`);
      const { title, author_name } = (await res.json()) as { title: string; author_name: string };
      if (use.channel && use.channel !== author_name) return result("broken", `now "${title}" by ${author_name}`);
      if (use.title && use.title !== title) return result("unsure", `now called "${title}" by ${author_name}`);
      return result("ok", `"${title}" by ${author_name}`);
    }
    const res = await get(url);
    await res.body?.cancel();
    if (res.status === 404 || res.status === 410) return result("broken", `page not found (${res.status})`);
    // Many sites turn automated visitors away, which says nothing about whether the page works for people.
    if (!res.ok) return result("unsure", `answered ${res.status}`);
    const [from, to] = [new URL(url), new URL(res.url)];
    if (from.pathname.length > 1 && to.pathname === "/") return result("broken", `now opens the home page, ${res.url}`);
    return result("ok", from.pathname === to.pathname ? "" : `now at ${res.url}`);
  } catch (e) {
    return result("unsure", (e as Error).message);
  }
}

const queue = [...uses];
const results: Result[] = [];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) results.push(await check(...next));
  }),
);

const lines = (status: Result["status"]) => results.filter((r) => r.status === status).map((r) => `${r.where}: ${r.url} ${r.detail}`.trim());
const report = [
  `${results.length} links checked: ${lines("ok").length} work, ${lines("broken").length} broken, ${lines("unsure").length} couldn't be checked.`,
  ...(lines("broken").length ? ["", "BROKEN", ...lines("broken")] : []),
  ...(lines("unsure").length ? ["", "COULDN'T CHECK (open these yourself)", ...lines("unsure")] : []),
].join("\n");
console.log(report);

if (process.env.GITHUB_ACTIONS) {
  const { appendFileSync } = await import("node:fs");
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\`\`\`\n${report}\n\`\`\`\n`);
  // GitHub cuts notes off at about 4,000 characters and shows ten, so long reports go out in parts.
  const note = (level: string, title: string, text: string) => {
    const parts = [""];
    for (const line of text.split("\n")) {
      if (parts.at(-1)!.length + line.length > 3500) parts.push("");
      parts[parts.length - 1] += `${line}\n`;
    }
    for (const part of parts) console.log(`::${level} title=${title}::${part.trim().replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A")}`);
  };
  note(lines("broken").length ? "error" : "notice", "Link check", report);
}
process.exitCode = lines("broken").length ? 1 : 0;
