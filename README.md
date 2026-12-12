# SkillBridge

AI-powered skill discovery and career development platform. SkillBridge helps people identify skills beyond
academic qualifications, understand their work preferences, discover suitable career paths, close skill gaps and
build practical proof of work.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS v4 with an earthy design system (ivory, beige, terracotta, espresso, sage, gold) defined as tokens in `src/app/globals.css`; Italiana (thin display) for large headings, Jost for body text; arch frames as the signature shape
- SQLite (better-sqlite3 + Drizzle ORM) for profiles; anonymous visitors are identified by an httpOnly cookie
- Zod validates every request body (and, from Stage 3, every AI response)
- AI calls run only on the server; API keys are never sent to the browser

## Getting started

```bash
npm install
cp .env.example .env.local   # add your keys (needed from Stage 3)
npm run dev                  # http://localhost:3000
```

Checks: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.

The database file is created automatically at `data/skillbridge.db` (override with `DATABASE_PATH`).

## AI analysis

AI runs only on the server (`src/lib/ai/client.ts`, `src/lib/server/skills-service.ts`) using Claude
(`claude-opus-5-5`) through the official Anthropic SDK with structured outputs.

- Put your key in `.env.local` as `ANTHROPIC_API_KEY`. With no key, or the placeholder from `.env.example`,
  the app runs in **demo mode**: a simple keyword analysis, clearly labelled in the UI.
- Every AI result is validated before it is stored or shown (`src/lib/skills/validate.ts`): each piece of
  evidence must quote text that actually appears in the cited entry, skills without valid evidence are dropped,
  "high" confidence needs two pieces of evidence, and the response is retried once if nothing valid remains.
- Results are cached per version of the user's story, and each visitor is limited to 10 analyses a day.

## Project structure

```
src/
  app/                 pages (/, /start, /experience, /preferences, /preferences/result) and API routes
  app/api/profile/     GET profile; PUT experience; PUT preferences (scored on the server)
  app/api/analysis/    GET/POST skills analysis
  components/ui/       shared design-system components (Button, Card, Badge, status states)
  components/layout/   header, footer, logo
  lib/experience/      experience sections config + validation + readiness rules
  lib/preferences/     work-preference questions + deterministic scoring
  lib/skills/          skills analysis schema, prompt, validation and demo mode
  lib/ai/              server-only Anthropic client and error mapping
  lib/db/              SQLite schema and connection
  lib/server/          server-only helpers (session cookie, JSON parsing)
```

## Build stages

1. ✅ Project foundation and landing page
2. ✅ Experience collection and work-preference assessment
3. ✅ AI skill identification and evidence
4. Combined preference and skills analysis
5. Career recommendations and skill gaps
6. 90-day roadmap
7. Proof-of-work projects
8. Opportunities

The work-preference check is a reflection tool, not a clinical or scientifically validated personality assessment.
