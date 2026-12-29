// Make a password reset link by hand, for someone who can't get the email. Site owner only: it needs DATABASE_URL.
//   node --env-file=.env.local scripts/reset-link.mjs person@example.com https://your-site.vercel.app
import { createHash, randomBytes } from "node:crypto";
import pg from "pg";

const [email, site] = process.argv.slice(2);
if (!email || !site || !process.env.DATABASE_URL) {
  console.error("Usage: node --env-file=.env.local scripts/reset-link.mjs <email> <site address>\nDATABASE_URL must be set to the site's database.");
  process.exit(1);
}
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const { rows } = await client.query("SELECT id FROM users WHERE email = $1", [email.trim().toLowerCase()]);
  if (!rows.length) {
    console.error("There is no account with that email in this database.");
    process.exitCode = 1;
  } else {
    const token = randomBytes(32).toString("base64url");
    const now = Date.now();
    await client.query("INSERT INTO password_resets (token_hash, user_id, created_at, expires_at) VALUES ($1, $2, $3, $4)", [
      createHash("sha256").update(token).digest("hex"),
      rows[0].id,
      new Date(now).toISOString(),
      new Date(now + 3_600_000).toISOString(),
    ]);
    console.log(`Works once, for one hour:\n${new URL(site).origin}/reset-password#${token}`);
  }
} finally {
  await client.end();
}
