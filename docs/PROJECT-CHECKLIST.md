# SkillBridge project checklist

Ticked items have been checked or completed. Each major section gets its own pull request.

## 1. Dashboard

- [x] Approved dashboard redesign (PR #15): merged into `restructure` (2026-12-12)
- [x] Dashboard data comes from the user's saved information (`/api/dashboard` reads only stored profile, skills, careers, roadmap, projects and opportunities; it never runs the AI)
- [x] New-user, partially completed and completed-profile states checked in the browser
- [x] Mobile (390px) and desktop (1366px) layouts checked: no horizontal overflow, no console errors, room left for the fixed mobile navigation
- Fixed: `npm run typecheck` failed on a fresh checkout (`LayoutProps` not found) because Next's route types weren't generated; the script now runs `next typegen` first

## 2. Discover Skills

- [x] Redesign the Discover Skills page: six short steps, shorter wording throughout, activity cards grouped by area, and a final "Discover" step with one clear button
- [x] Personal information and experiences (About you, Education steps)
- [x] Activities covering education, hobbies, volunteering, side businesses and informal work: grouped under those headings, with new cards for studying, casual work, side businesses and hobbies
- [x] A box under each group so people can type anything the cards don't list; it counts as an activity and is used in the analysis
- [x] Write about experiences: the story pages, now promoted on the final step and returning there when done
- [x] CV and portfolio uploads
- [x] Public portfolio and social links, with proper link types for LinkedIn, Instagram, TikTok, Facebook, YouTube, Behance and GitHub
- [x] Supported social account connections: only GitHub and YouTube (direct, official sign-in). Platforms without direct access were removed from the connect list; people add those as links instead
- [x] Clear button to start AI skill discovery: "Discover my skills" on the last step starts the analysis straight away
- Simpler skills results: a short "We found N skills" summary, one piece of evidence per skill with "Show details" for the rest, and the full breakdown behind "See full breakdown"
- "AI-inferred" is now labelled "Potential"
- Demo mode recognises answers from the new cards (bookkeeping, marketing, teamwork)

## 3. Skills Profile

- [x] Display all discovered skills
- [x] Show evidence supporting each skill (one quote up front, the rest under "Show details")
- [x] Label skills as Demonstrated, Self-reported or Potential
- [x] Confidence levels with a one-line explanation of what each label means
- [x] Confirm, edit or reject skills
- [x] Add missing evidence: "Add evidence" on each skill (up to 3 examples). Examples are read by the next analysis as the person's own words, so a self-reported skill can become Demonstrated. The page prompts "Update your skills" when there's new evidence
- [x] All decisions saved (confirm, edit, remove, added skills, added examples) and kept when the analysis is re-run

## 4. Career Paths

- [x] Top three recommended careers, best indicative fit first ("Best match", "Option 2", "Option 3")
- [x] A short, clear reason for each (one sentence)
- [x] Skills the user already has (green chips)
- [x] Skills to develop (needed-to-start first)
- [x] How existing evidence supports each recommendation ("Why we think this" quotes the person's own words; every skill's evidence under "Show details")
- [x] Indicative fit score with a plain label (Strong / Good / Possible fit) and what it rests on most; the six-part breakdown under "Show details"
- [x] Career comparison: side-by-side table on desktop, one block per career on phones
- [x] Detailed evidence, scores and notes behind "Show details"
- [x] Select a career and go to its roadmap: "Choose this career" opens the roadmap with that career selected
- Fixed: demo careers could count the same skill twice in one path

## 5. My Roadmap

- [x] Generate a 90-day roadmap for the chosen career (opens from "Choose this career")
- [x] Three phases: Learn, Build, Get Ready (shown as tabs, one at a time)
- [x] Practical tasks with step-by-step instructions ("How to do it")
- [x] Estimated time for each task, plus hours left overall
- [x] Expected results for each task ("You'll have") and a milestone for each phase
- [x] Mark tasks complete
- [x] Save progress automatically (with a "Saved" indicator)
- [x] Show overall progress and the next recommended task
- Simpler page: full table moved behind "See the whole plan as a table"
- Fixed: finishing a phase no longer jumps the page to the next phase mid-click
- Fixed: "Make the other roadmaps" button overflowed on phones

## 6. Proof of Work

- [x] Recommend practical projects for the chosen career (made automatically when you arrive from the roadmap)
- [x] Explain what each project shows ("Shows you can use … and that you're building …", from checked skills only)
- [x] Step-by-step instructions (tick-off steps once started)
- [x] Expected deliverables ("What you'll finish")
- [x] Start and track projects (Start project, steps saved across refreshes and sessions)
- [x] Submit write-ups, links and files as proof (guardian consent still needed for under-18 links and files)
- [x] Mark projects complete (still needs proof; starting or ticking steps never completes a project)
- [x] Completed projects on My Profile ("Your proof of work", self-reported, never verified)
- Career path from the URL is checked against the person's own paths; unknown paths are refused
- No duplicate project lists on refresh, revisit or double click
- Switching career keeps finished projects on My Profile
- Older saved proof loads unchanged, with an empty steps list

## 7. Opportunities

- [x] Internships
- [x] Entry-level jobs
- [x] Graduate programmes (new type, sample listings added)
- [x] Scholarships (new type, sample listings added) and training
- [x] Mentorship
- [x] Volunteering and community (volunteer, church, community projects and groups in one filter)
- [x] Matched to the person's career paths, skills, skill gaps and interests, with age rules
- [x] Search (every word, across role, skills, place and organisation) and filters (type, remote/in person, location, saved)
- [x] "Why it matches you" on every listing, from the person's own results
- [x] Every sample listing labelled "Sample", fictional organisations, no application links
- [x] Ready for real providers: provider interface, listing checks (schema, https-only public links, expired and duplicate listings dropped), docs/OPPORTUNITY-PROVIDERS.md
- Simpler cards: summary and reasons up front, skills, deadline and apply link behind "Show details"

## 8. My Profile

- [x] Personal information (name, age range, location, situation) with a "filled in" progress header
- [x] Edit information: every Edit link opens the right step and "Save and back to profile" returns here
- [x] Education and experience (education, written stories by section, activities)
- [x] Discovered and confirmed skills (confirmed list, how many still to check)
- [x] Work preferences (strongest three and best setting)
- [x] Connected accounts (GitHub and YouTube status; tokens never sent to the browser)
- [x] Portfolio links and uploaded documents (only the owner can open files)
- [x] Career interests, chosen career and career paths
- [x] Proof-of-work projects (finished, self-reported)
- [x] Manage information and connections (manage links, delete data or leave the demo)

## 9. AI Intelligence

Live AI was checked only with a simulated AI client in automated tests, because no real Anthropic API key is available here. A real-key run is still needed. Demo mode was checked in the browser on desktop and mobile.

- [x] AI skill discovery works (live request settings, validation, storage; simulated client)
- [x] AI skill insights work (simulated client)
- [x] AI career recommendations work (simulated client)
- [x] AI roadmap generation works (simulated client)
- [x] AI proof-of-work recommendations work (simulated client)
- [x] Every skill has supporting evidence: each quote must appear in what the person shared, and skills without evidence are removed
- [x] AI can't invent experience or achievements with figures. Every generated text field in all five features is checked:
  - Figures that aren't in the person's own words are removed from statements about the person: years of experience, percentages, customer counts, money, awards. Spelled-out numbers ("five years") and vague amounts ("hundreds of customers") are caught too.
  - Plan text keeps targets, durations, dates and task numbers ("2 hours a week", "by day 30", "make 3 flyers").
  - SkillBridge's own counts ("we found 4 skills") are kept.
  - The person's own figures ("2 years", "three small businesses", "2023") are kept.
  - Known limit: claims without any number (for example "you led a team") are not caught by this check; the evidence and skill rules cover skills, but not every sentence.
- [x] Work preferences are never described as a scientifically validated personality result (AI text with such claims is removed; the report section is now called "Work style and traits")
- [x] Users can correct AI results (confirm, edit, remove, add examples, add skills, re-run); changes stay after a refresh
- [x] AI errors and unavailable services: refusals, cut-off answers, timeouts, busy or unreachable service and a bad key all show a friendly message, and nothing is saved
- [x] API keys and AI calls stay on the server (the AI client is server-only, and no client component imports it)

## 10. Integrations

There are no real GitHub or Google app credentials in this environment. The connections were verified with local stand-ins for GitHub and Google: in automated route tests, and in a full browser journey on desktop and mobile. A test with real accounts still needs the credentials in `docs/INTEGRATIONS.md`.

- [x] GitHub connection (stand-in): official sign-in page, no scopes, PKCE; connected only after approval; repositories read for skill discovery; revoked access asks to reconnect; reconnecting works
- [x] YouTube connection (stand-in): read-only permission only; an unticked permission connects nothing and says why; an expired token that can't be refreshed asks to reconnect
- [x] Public-link alternatives for LinkedIn, Instagram, TikTok, Facebook and Behance, labelled "public link, not checked by SkillBridge" (links are saved, never opened or read)
- [x] Platforms needing approval or without access are explained one by one, with a link to add instead; a platform without server keys says "Not switched on" (not "Coming soon")
- [x] Users can disconnect accounts (Connect step; the profile links there), with a confirmation
- [x] Disconnecting deletes the tokens, imported data and pending sign-in attempts, removes the account's evidence from saved skills, and replaces the text written from it; a skill left without concrete evidence is no longer "demonstrated"
- [x] Results built on a disconnected account are no longer presented as current (only those made since the account was first used). Insights and career paths: AI text deleted, shown as removed until made again. Roadmaps and projects: marked out of date with a notice, sentences naming the account removed, skills only the account supported moved to "to build", never reused, left out of the report. Roadmap progress, project proof and evidence from other sources are kept. Details in `docs/INTEGRATIONS.md` ("What disconnecting deletes and invalidates"); regression tests in `connect-routes.test.ts`
- [x] Never requests platform passwords: the only password field is for a SkillBridge account, platform sign-in happens on the platform's own page, and links with credentials are rejected
- [x] Connections are skippable ("Skip for now"), and turned off on the fictional demo profile
- [x] Followers, likes, views and stars are never requested or used

## Roadmaps by skill set (after the hackathon)

These replace the 90-day roadmap in section 5. The AI roadmap code (`src/lib/roadmap`, `roadmap-service.ts`) is still there but no page uses it.

- [x] Choose a tech skill set: web development, social media management, graphic design, video editing, digital marketing, content writing, virtual assistance, Python programming or data analysis (`src/lib/learn/tracks.ts`)
- [x] Each has its own standard number of days, worked out from its lessons at 1 hour a day. People can choose 30 minutes or 2 hours instead
- [x] Skills run in order; each step opens one exact lesson (`src/lib/learn/catalogue.ts`, `catalogue-tech.ts`; links are never written by AI)
- [x] The next step opens after a write-up and a correct quick question. Self-reported, never called verified
- [x] "Choose this career" opens the matching skill set, or says there isn't one yet
- [x] One skill can be learned on its own (`/learn`)
- [x] "Request this skill" saves what people want. The owner sees the counts at `/owner/requests` (set `OWNER_EMAILS`)
- [x] Computer skill sets (`catalogue-computer.ts`): UI/UX design, backend development, mobile apps, cybersecurity basics, IT support
- [x] YouTube videos on every step, opening at the right part where the video lists its chapters (`videos.ts`)
- [x] Check every lesson, app and video link (`npm run check-links`, and on GitHub when lessons change)
- [ ] Run the link check weekly: needs `check-links.yml` on `main`, because GitHub only runs schedules from the default branch
- [x] Skills from what people type themselves, without an AI key (`src/lib/skills/own-words.ts`)
- [x] Cloudflare Workers AI reads what adults write on Discover Skills, with the rules as backup (needs `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AI_TOKEN` in Vercel; not yet tried with a real token)
- [ ] AI feedback and questions
- [ ] Later, with partners: vocational skills learned in person, where people upload certificates and work to show employers

## Starting points and password reset

- [x] After signing up or in: Discover, Build or Become (`/start`), in any order
- [x] Become works without Discover: pick the skills you have and your age range, and see matches. Finished roadmap skills count too
- [x] "Forgot your password?": a link by email that works once, for an hour, and signs out every browser
- [x] `SMTP_USER` and `SMTP_PASS` set on Vercel, and a reset email tested
- [ ] Real opportunities: every listing is still a sample

## 11–12

Not started. See the full list in the project brief.
