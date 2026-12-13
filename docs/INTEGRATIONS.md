# Account integrations

SkillBridge connects to **GitHub** and **YouTube** only, through their official OAuth sign-in. People sign in on
GitHub's or Google's own page; SkillBridge never sees or asks for a password. Every other platform is added as a
public link, which SkillBridge stores but never opens, signs in to or reads.

## What each connection reads

| Platform | Permission | Reads | Never reads |
|---|---|---|---|
| GitHub | none (public data only, read-only) | profile name and bio; public, non-fork repositories: name, description, languages, topics, README excerpt, number of commits by the person | private repositories, stars, forks, followers |
| YouTube | `youtube.readonly` | channel title and description; titles and descriptions of public uploads | view, like and subscriber counts, comments, watch history |

YouTube data is deleted after 30 days unless it is synced again (YouTube API policy).

## Setting up real credentials

All values go in server environment variables (see `.env.example`). None of them is ever sent to the browser.

1. `SKILLBRIDGE_BASE_URL`: the public `https://` address of the site. OAuth redirect URLs are built from this, never
   from the request.
2. `SKILLBRIDGE_TOKEN_KEY`: `openssl rand -base64 32`. Access and refresh tokens are encrypted with it (AES-256-GCM).
   Without it, connecting stays switched off rather than storing tokens in plain text.
3. **GitHub**: create an OAuth app (GitHub → Settings → Developer settings → OAuth Apps) with the callback URL
   `<SKILLBRIDGE_BASE_URL>/api/connect/github/callback`, then set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.
   No approval from GitHub is needed.
4. **YouTube**: in Google Cloud, enable the YouTube Data API v3, configure the OAuth consent screen, and create an
   OAuth client (Web application) with the redirect URI `<SKILLBRIDGE_BASE_URL>/api/connect/youtube/callback`. Set
   `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. `youtube.readonly` is a sensitive scope: until Google verifies the
   app, sign-in shows an "unverified app" warning and only listed test users can connect. Plan for Google's
   verification before a public launch.

## Platforms that can't be connected

| Platform | Why | Alternative |
|---|---|---|
| LinkedIn | Sign-in only shares name, email and photo; experience data needs LinkedIn partner approval | public profile link |
| Instagram | Business/creator accounts only, after Meta app review | public profile link |
| TikTok | Reading videos needs TikTok app review | public profile or video link |
| Facebook | Reading posts or pages needs Meta app review | public page or post link |
| Behance | No API access for new apps | public portfolio link |

## Safety rules in the code

- **Before an account counts as connected:**
  - The connection attempt is single-use, tied to the person and platform, and expires after 10 minutes.
  - Every attempt uses PKCE.
  - Nothing is shown as connected until the platform has issued a token.
- **Revoked or missing access:**
  - Revoked or expired access shows "Needs reconnecting", and that account's data stops being used.
  - An unticked YouTube permission is reported as a missing permission, and nothing is connected.
- **Disconnecting:** see "What disconnecting deletes and invalidates" below.
- **Who can connect:**
  - Under-18s need a parent's or guardian's agreement first.
  - The fictional demo profile can't connect accounts.
- **What's never used:** follower, like, view or star counts are never requested or used as evidence.

## What disconnecting deletes and invalidates

The same clean-up runs when YouTube data passes its 30-day limit (for skills analyses older than that).
Code: `disconnect` and `stripAccountEvidence` in `src/lib/server/connections.ts`, and `src/lib/server/withdraw.ts`.

**Deleted:**

- The connection: access and refresh tokens, imported repositories, videos and profile details. Access is also revoked at the platform (best effort; if the platform can't be reached, everything is still deleted here).
- Any sign-in attempts still pending for that platform.
- In every saved skills analysis, each evidence quote from the account.
- In those analyses, the AI text written while reading the account. A skill's explanation becomes "Based on what you told us in …", its next step and "where it transfers" are cleared, and the summary becomes neutral.
- Skills whose only evidence was the account. An analysis left with no skills is deleted.

**Invalidated.** This applies only to results made at or after the first skills analysis that used the account. Results made earlier never saw the account and are left alone. If no saved analysis used the account, nothing is invalidated.

| Result | What happens | Why |
| --- | --- | --- |
| Combined profile (insights) | Its AI text and skills snapshot are deleted. The page says it was removed because the account was disconnected, and offers to make it again. It is never reused or shown in the report. | It describes the person from all their skills at once, so the account's part can't be reliably separated out. |
| Career paths | Same as insights. Opportunities and new roadmaps or projects then wait for new career paths. | Same reason. |
| Roadmaps | Kept and readable, but marked **out of date**, with a notice naming the account. Never reused when the person asks for a roadmap again, and left out of the report. | The person may be part-way through. Their ticked tasks are stored separately and are kept. |
| Projects | Kept and marked out of date, the same as roadmaps. Never reused. | The person's proof (notes, links, files, ticked steps) is stored separately and is kept. |

**Text removed from roadmaps and projects.** Every sentence that names something only the account could have supplied is removed:

- the account's URLs and repository names (e.g. `ada/shop`);
- titles of several words, or with digits, separators or capitals inside (e.g. "Pricing a stall", "StockTracker");
- exact quotes of 16 or more characters taken from the account;
- phrases such as "your GitHub" or "YouTube channel";
- "(connected)" labels.

A string with nothing left reads "Removed: it used a disconnected account." Any skill that only the account supported is changed from "a skill you have" to "a skill to build".

**Kept:**

- Evidence from answers, documents, images, links and other connected accounts.
- The person's own skill edits.
- Roadmap progress and project proof.
- Everything made before the account was used.

**Limitation.** A one-word title such as "portfolio" is not used to find text, because it would also remove ordinary advice. A roadmap or project could therefore still mention it. That is why roadmaps and projects are always marked out of date as a whole, not only cleaned, until the person makes new ones.

## Testing without real accounts

In development and tests (never in production), `SKILLBRIDGE_INTEGRATION_MOCK_URL` sends every GitHub and Google
call to a local stand-in server, for example `http://localhost:4020/github.com/login/oauth/authorize`. The route tests
in `src/app/api/connect/connect-routes.test.ts` use fakes in the same way.
