# SkillBridge

AI-powered skill discovery and career development platform. SkillBridge helps people identify skills beyond
academic qualifications, understand their work preferences, discover suitable career paths, close skill gaps and
build practical proof of work.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS v4 with an earthy design system (ivory, beige, terracotta, espresso, sage, gold) defined as tokens in `src/app/globals.css`; Italiana (thin display) for large headings, Jost for body text; arch frames as the signature shape
- Postgres + Drizzle ORM: a hosted Postgres (e.g. free Neon) when `DATABASE_URL` is set, otherwise an embedded Postgres (PGlite) so local development needs no setup; anonymous visitors are identified by an httpOnly cookie
- Zod validates every request body (and, from Stage 3, every AI response)
- AI calls run only on the server; API keys are never sent to the browser

## Getting started

```bash
npm install
cp .env.example .env.local   # add your keys (needed from Stage 3)
npm run dev                  # http://localhost:3000
```

Checks: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.
Lesson, app and video links: `npm run check-links` (needs open internet; also runs on GitHub when lessons change).

Without `DATABASE_URL`, an embedded database is created automatically in `data/pglite` (override with `PGLITE_DATA_DIR`). Tables are created on first start.

## AI analysis

AI runs only on the server (`src/lib/ai/client.ts`, `src/lib/server/skills-service.ts`) using Claude
(`claude-opus-5-5`) through the official Anthropic SDK with structured outputs.

- Put your key in `.env.local` as `ANTHROPIC_API_KEY`. With no key, or the placeholder from `.env.example`,
  the app runs in **demo mode**: a simple keyword analysis, clearly labelled in the UI.
- **Cloudflare Workers AI (free, skill discovery only):** set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AI_TOKEN`, and no Anthropic
  key. `src/lib/ai/cloudflare.ts` tries each model in `CLOUDFLARE_AI_MODELS`, then falls back to the rules in
  `src/lib/skills/demo.ts`. Only text is sent, without phone numbers, emails, links, images or connected accounts, and only for
  adults: under-18s always use the rules. Everyone else sees a note and can choose no AI. Each person gets 3 AI readings a day.
  Careers, roadmaps and projects still use the rules.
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
  by their content, not their name, stored in the database (never in a public folder), and their text is extracted for the analysis.
- Public links are validated (correct site, public address, no credentials) and treated as self-reported.
- Account connections (`src/lib/integrations/`, one service per platform) use official OAuth only:
  - **GitHub** (no scopes: public profile and repositories, read-only) and **YouTube** (`youtube.readonly`:
    channel and video titles/descriptions; view, like and subscriber counts are never requested; data is
    deleted after 30 days) are built. They show "Not switched on" until their credentials, `SKILLBRIDGE_TOKEN_KEY`
    and `SKILLBRIDGE_BASE_URL` are set (see `.env.example` and `docs/INTEGRATIONS.md`).
  - **LinkedIn, Instagram, TikTok, Facebook and Behance** can't be connected (they need platform approval, or
    have no API for new apps). The Connect step explains why for each and offers a public link instead.
  - Connecting is turned off on the fictional demo profile, so real accounts are never mixed with sample data.
  - Security: single-use OAuth state (hashed, bound to the visitor and platform, 10-minute expiry), PKCE,
    fixed redirect URIs, start via POST only, tokens encrypted with AES-256-GCM and never sent to the browser,
    refresh where supported, revoke on disconnect, and disconnect deletes imported data, including evidence
    quotes in saved analyses; insights and career paths built on the account are withdrawn and roadmaps and
    projects marked out of date (see `docs/INTEGRATIONS.md`). Logs never include tokens.
- Age is collected at onboarding (no minimum age). Under-18s need a parent's or guardian's agreement before
  they can upload files or add links (Nigeria Data Protection Act 2023); this is enforced on the server.

## Accounts (sign in and sign up)

- `/signup` and `/login`: email + password (scrypt hashes, no extra service) and, when configured, "Continue with Google".
- Guests still work without an account. Signing up attaches the browser's guest profile, so progress is kept.
  Signing in on a device with guest progress: an empty account takes that progress; otherwise the account's
  own progress opens and the guest progress stays on the device (it returns after signing out).
- A profile owned by an account opens only for a signed-in browser (httpOnly `sb_session` cookie, 30 days;
  only a SHA-256 of the token is stored). Five wrong passwords pause sign-in for 15 minutes.
- Under-18s need a guardian's name and agreement to sign up (recorded as the profile's guardian consent).
- "Delete my account" on My Profile deletes the profile, the account and its sessions.
- Google sign-in uses the same `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` as the YouTube connection plus
  `SKILLBRIDGE_BASE_URL`. Add `<SKILLBRIDGE_BASE_URL>/api/auth/google/callback` to the client's authorised
  redirect URIs. Without these, the Google button is simply hidden.
- After signing up or in, `/start` offers three ways in: Discover (find your skills), Build (roadmaps) and Become (opportunities).
- `/owner/requests` lists the skills people asked for, with counts. Set `OWNER_EMAILS` to the owner's account email, after creating that account.
- "Forgot your password?" emails a link that works once, for an hour. It needs `SMTP_USER` and `SMTP_PASS` (for Gmail, an
  app password). Links use the branch address on Vercel previews, otherwise `SKILLBRIDGE_BASE_URL` or the Vercel production address.
- If someone can't get the email, the site owner can make a link: `node --env-file=.env.local scripts/reset-link.mjs <email> <site address>`
  (needs `DATABASE_URL`).

## Hosted demo

Free option: **Vercel (Hobby) + Neon Postgres (free)**.

1. Create a free Neon project and copy its **pooled** connection string.
2. Import the GitHub repo in Vercel, choose the `demo` branch as the production branch, and add the
   environment variable `DATABASE_URL` (the Neon string). Tables are created on the first request.
3. Optional: `ANTHROPIC_API_KEY` (without it the AI runs in labelled demo mode), and for account
   connections `SKILLBRIDGE_BASE_URL` (the Vercel URL), `SKILLBRIDGE_TOKEN_KEY`
   (`openssl rand -base64 32`), `GITHUB_CLIENT_ID`/`SECRET`, `GOOGLE_CLIENT_ID`/`SECRET`.

Uploads are limited to 4 MB to fit Vercel's request size limit. `/api/health` checks the database.
The `Dockerfile` also runs the app on any Docker host (set `DATABASE_URL`, or mount `/data` for the
embedded database).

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
  lib/db/              Postgres schema, migrations and connection
  lib/server/          server-only helpers (session cookie, JSON parsing)
```

## Build stages

1. ✅ Project foundation and landing page
2. ✅ Experience collection and work-preference assessment
3. ✅ AI skill identification and evidence (with the Screen 3 redesign: activity cards, uploads, review)
4. Combined preference and skills analysis
5. Career recommendations and skill gaps
6. Skill roadmap (days depend on the skill set)
7. Proof-of-work projects
8. Opportunities

The work-preference check is a reflection tool, not a clinical or scientifically validated personality assessment.
