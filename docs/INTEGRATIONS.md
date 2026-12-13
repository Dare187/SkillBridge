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
- **Disconnecting:**
  - Access is revoked at the platform (best effort), and the tokens and imported data are deleted.
  - The account's evidence is removed from saved skills analyses, and the AI text written from it is replaced with neutral wording.
  - A skill left without concrete evidence is no longer marked "demonstrated".
- **Who can connect:**
  - Under-18s need a parent's or guardian's agreement first.
  - The fictional demo profile can't connect accounts.
- **What's never used:** follower, like, view or star counts are never requested or used as evidence.

## Testing without real accounts

In development and tests (never in production), `SKILLBRIDGE_INTEGRATION_MOCK_URL` sends every GitHub and Google
call to a local stand-in server, for example `http://localhost:4020/github.com/login/oauth/authorize`. The route tests
in `src/app/api/connect/connect-routes.test.ts` use fakes in the same way.
