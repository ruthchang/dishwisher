# DishWisher — contributor and coding-agent instructions

Read this file first. It captures established project decisions and safeguards; it does not grant access to credentials, production data, or deployment authority.

## Start each session

1. Inspect the actual checkout, `git status`, branch, recent commits and open PRs. If relevant and access permits, verify the current Vercel deployment of `dishwisher.com` against its exact commit SHA. Do not assume a prior conversation or preview is current.
2. Read [design decisions](docs/DESIGN_DECISIONS.md), [roadmap/current handoff](docs/ROADMAP.md), [release checklist](docs/RELEASE_CHECKLIST.md), and [regression history](docs/REGRESSION_HISTORY.md). Current code, tests, and observed deployment status are authoritative for implementation. Ask if conflicting instructions would change an approved behavior.
3. Preserve existing work. Prefer focused, testable changes; continue independently to a bounded milestone, reporting evidence and gaps. Minimize steps requiring the owner's Mac or iPhone. Stop for an important product decision, access blocker, risky external action, or release milestone.
4. Use a feature/fix branch and review its diff. Do not merge/publish to production without the owner's authorization and relevant verification. A push to a linked Vercel branch can trigger a deployment.

## Non-negotiable safeguards

- Protect user accounts, private dishes/wishes, friend profiles and opinions. Enforce authorization server-side and test anonymous and other-account access; never rely on client filtering alone.
- Never put secrets, production database connection strings, personal records, friend contact data, tokens, or live logs containing private information in this public repo or an agent prompt. Use environment-specific credentials through approved secret management.
- Never run Prisma schema push/reset, migrations, destructive operations, or test writes against production. Production schema changes require a reviewed migration, backup/recovery plan, explicit approval, and separately verified target. Use disposable PostgreSQL for tests.
- Do not disable authentication, Vercel protections/firewall, TLS verification, or rate limits to get a test to pass. Use approved scoped access; report a blocker rather than asking for production secrets.
- Preserve independent friend recommendation and numerical rating fields. An absent rating is not zero or a negative opinion; a rating alone is not a recommendation. Avoid rewriting historical data or deduplicating by name alone.
- Keep the existing simple, mobile-friendly design. Do not introduce unrelated features, decorative clutter, or revive removed elements when fixing a bug.

## Development and verification

- Stack: Next.js App Router, React, TypeScript, Prisma 7 with PostgreSQL adapter, PostgreSQL (hosted on Supabase in production), Vercel, npm lockfile. CI uses Node 22.
- Install locked dependencies with `npm ci`; see the release checklist and `.github/workflows/functional.yml` for isolated PostgreSQL and browser setup. Prefer current CI over stale README sections.
- Run focused tests, relevant full regression tests, `npm run build`, and applicable lint/security checks. Never claim a skipped check passed. `node --test tests/collection-dishes.test.mjs` exercises the collection projection without a database (use a Node version supporting TypeScript stripping).
- Functional tests use real APIs on a disposable local server/database. Browser tests use Chromium and WebKit at mobile viewport with a local HTTPS proxy. See the workflow for the pinned Playwright install.
- Review the exact candidate on Vercel preview when available; no real customer writes for testing. Verify production after an approved release by commit, target, hostname, and runtime status.
- Update these docs when durable behavior, regression coverage, or release status changes; distinguish verified facts from proposals and unresolved QA.
