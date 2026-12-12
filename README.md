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
- The analysis reads everything the person shared (`src/lib/skills/sources.ts`): ticked activity cards,
  follow-up answers and notes, written stories, text from an uploaded CV or portfolio documents, portfolio
  images (sent to the model as images), and public links (listed, never fetched).
- Every skill is labelled **demonstrated** (concrete work in a story, document or image), **self-reported**
  (ticked, tapped or told, without detail) or **potential** (within reach). Ticking a card is never proof.
- Every AI result is validated before it is stored or shown (`src/lib/skills/validate.ts`): each piece of
  evidence must cite a real source and quote words that actually appear in it, skills without valid evidence
  are dropped, "demonstrated" needs concrete evidence, self-reported skills are capped at medium confidence and
  potential skills at low, "high" needs two different sources, and the response is retried once if nothing
  valid remains.
- People confirm, edit or remove each skill on the review screen. Decisions are stored separately
  (`profiles.skill_review`) and survive re-runs.
- Results are cached per version of the inputs, and each visitor is limited to 10 analyses a day.

## Uploads, links and account connections

- CV (PDF or DOCX) and portfolio files (PDF, DOCX, PNG, JPG, WebP), 5 MB each. Files are checked on the server
  by their content, not their name, stored outside the web root with private permissions (`UPLOADS_DIR`,
  default `./data/uploads`), and their text is extracted for the analysis.
- Public links are validated (correct site, public address, no credentials) and treated as self-reported.
- Account connections (`src/lib/integrations/`, one service per platform) use official OAuth only:
  - **GitHub** (no scopes: public profile and repositories, read-only) and **YouTube** (`youtube.readonly`:
    channel and video titles/descriptions; view, like and subscriber counts are never requested; data is
    deleted after 30 days) are built. They stay "Not set up yet" until their credentials, `SKILLBRIDGE_TOKEN_KEY`
    and `SKILLBRIDGE_BASE_URL` are set (see `.env.example`).
  - **Instagram, TikTok, Facebook** show "Approval required", **LinkedIn** "Limited" (its open API shares no
    experience or skills) and **Behance** "Not available". Each offers a link or upload instead.
  - Security: single-use OAuth state (hashed, bound to the visitor and platform, 10-minute expiry), PKCE,
    fixed redirect URIs, start via POST only, tokens encrypted with AES-256-GCM and never sent to the browser,
    refresh where supported, revoke on disconnect, and disconnect deletes imported data, including evidence
    quotes in saved analyses. Logs never include tokens.
- Age is collected at onboarding (no minimum age). Under-18s need a parent's or guardian's agreement before
  they can upload files or add links (Nigeria Data Protection Act 2023); this is enforced on the server.

## Hosted demo

The `Dockerfile` builds a production image; `railway.json` deploys it on Railway with a health check at
`/api/health`. Mount a persistent volume at `/data` (database and uploads live there). Without
`ANTHROPIC_API_KEY` the AI runs in labelled demo mode.

## Project structure

```
src/
  app/                 pages (/, /start, /experience, /experience/story, /preferences, /skills) and API routes
  app/api/profile/     GET profile; PUT experience, activities, links, about (age, guardian), preferences
  app/api/uploads/     POST (multipart) and DELETE uploaded files
  app/api/analysis/    GET/POST skills analysis; PUT review decisions
  components/discover/ Screen 3: activity cards, follow-ups, about you, connect step
  components/ui/       shared design-system components (Button, Card, Badge, status states)
  components/layout/   header, footer, logo
  lib/activities/      activity cards and follow-up questions (catalog) + validation
  lib/connect/         upload rules and public-link validation
  lib/about/           age bands and guardian consent
  lib/discovery/       combined readiness rules
  lib/experience/      written-story sections config + validation
  lib/preferences/     work-preference questions + deterministic scoring
  lib/skills/          skills analysis schema, prompt, validation and demo mode
  lib/ai/              server-only Anthropic client and error mapping
  lib/db/              SQLite schema and connection
  lib/server/          server-only helpers (session cookie, JSON parsing)
```

## Build stages

1. ✅ Project foundation and landing page
2. ✅ Experience collection and work-preference assessment
3. ✅ AI skill identification and evidence (with the Screen 3 redesign: activity cards, uploads, review)
4. Combined preference and skills analysis
5. Career recommendations and skill gaps
6. 90-day roadmap
7. Proof-of-work projects
8. Opportunities

The work-preference check is a reflection tool, not a clinical or scientifically validated personality assessment.
