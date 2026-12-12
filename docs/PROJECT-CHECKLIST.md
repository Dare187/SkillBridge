# SkillBridge project checklist

Ticked items have been checked or completed. Each major section gets its own pull request.

## 1. Dashboard

- [x] Approved dashboard redesign (PR #15): merged into `restructure` (2026-12-12)
- [x] Dashboard data comes from the user's saved information (`/api/dashboard` reads only stored profile, skills, careers, roadmap, projects and opportunities; it never runs the AI)
- [x] New-user, partially completed and completed-profile states checked in the browser
- [x] Mobile (390px) and desktop (1366px) layouts checked: no horizontal overflow, no console errors, room left for the fixed mobile navigation
- Fixed: `npm run typecheck` failed on a fresh checkout (`LayoutProps` not found) because Next's route types weren't generated; the script now runs `next typegen` first

## 2. Discover Skills

- [ ] Redesign the Discover Skills page
- [ ] Personal information and experiences
- [ ] Activities: education, hobbies, volunteering, side businesses, informal work
- [ ] Written experiences
- [ ] CV and portfolio uploads
- [ ] Public portfolio and social links
- [ ] Supported social account connections
- [ ] Clear button to start AI skill discovery

## 3–12

Not started. See the full list in the project brief.
