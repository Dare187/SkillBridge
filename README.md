# SkillBridge

AI-powered skill discovery and career development platform. SkillBridge helps people identify skills beyond
academic qualifications, understand their work preferences, discover suitable career paths, close skill gaps and
build practical proof of work.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS v4 with a navy / blue / white design system (`src/app/globals.css`)
- AI calls run only on the server; API keys are never sent to the browser

## Getting started

```bash
npm install
cp .env.example .env.local   # add your keys (needed from Stage 3)
npm run dev                  # http://localhost:3000
```

Checks: `npm run lint`, `npx tsc --noEmit`, `npm run build`.

## Project structure

```
src/
  app/                 routes (landing page, /start, error and 404 pages)
  components/ui/       shared design-system components (Button, Card, Badge, status states)
  components/layout/   header, footer, logo
  lib/                 shared helpers and the journey definition
```

## Build stages

1. ✅ Project foundation and landing page
2. Experience collection and work-preference assessment
3. AI skill identification and evidence
4. Combined preference and skills analysis
5. Career recommendations and skill gaps
6. 90-day roadmap
7. Proof-of-work projects
8. Opportunities

The work-preference check is a reflection tool, not a clinical or scientifically validated personality assessment.
