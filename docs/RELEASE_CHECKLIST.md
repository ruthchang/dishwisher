# DishWisher — release verification checklist

For the exact candidate commit. This is not authorization to deploy or alter production. Preserve existing data, account privacy, and approved UI.

## Before implementation

- [ ] Inspect git status/branch, recent commits, relevant open PRs and applicable instructions; preserve uncommitted work. Identify the bug, expected behavior and relevant prior tests.
- [ ] Inspect intended Vercel project, environment and commit; branch pushes may auto-deploy previews. Recheck main and current production before release.
- [ ] Use Node compatible with CI (Node 22), npm lockfile and a disposable PostgreSQL 16 database. Never point tests at live Supabase; no production tokens/credentials/logs in commits. Confirm both DATABASE_URL and DIRECT_URL reference the isolated target before any Prisma write.
- [ ] If schema changes are required, review a safe additive migration and rollback/recovery plan, test against isolated data, obtain separate approval for a live migration. No schema work for documentation or view-only changes.

## Local/CI checks

Use `.github/workflows/functional.yml` as the executable source for current CI. Example local commands after provisioning a dedicated PostgreSQL 16 test DB (use **only** local disposable credentials):

```sh
# Example values mirror CI, not production. Start the isolated DB first.
export DATABASE_URL=postgresql://test:test@127.0.0.1:5432/dishwisher_test
export DIRECT_URL="$DATABASE_URL"
export ENABLE_VERIFIED_FRIEND_CLAIMS=true
npm ci
# Schema push is ONLY for the disposable database.
npx prisma db push
npm run build
node --test tests/collection-dishes.test.mjs
# Start npm run start in a separate process at port 3000, wait until /api/data responds.
node --test tests/functional.mjs
```

- [ ] Run applicable focused tests, full API functional tests, `npm run build`, relevant lint/type checks, and dependency security checks (review findings rather than forced lockfile/dependency upgrades).
- [ ] Follow the pinned Playwright installation and local HTTPS proxy steps in the workflow, then `npx playwright test tests/browser.spec.mjs --workers=1 --reporter=list`. Secure cookies require HTTPS for production-mode browser testing. The locally generated test certificate is for the test server only, not a certificate users must install on their phones.
- [ ] Cover recommendation-only, rating-only, clearing, link/deduplication, filters, wishes, login/logout/account isolation, app actions and persistence. Use synthetic test accounts, not real records.
- [ ] Verify mobile layout/navigation at small viewport, menu collapse and friendly pending/unrated states. Linux WebKit coverage helps but does not replace a real iPhone check; mark physical QA pending when unavailable.
- [ ] Record actual pass/fail/skipped counts, exact commit, runtime, and any blocked checks. GitHub Actions limits previously interrupted testing; prefer local tests where possible and don't repeatedly rerun quota-consuming jobs without reason.

## Preview and release

- [ ] Open a focused PR; review diff, authorization boundaries, private-data handling, and deployment target. No unrelated changes.
- [ ] Verify candidate Vercel preview READY and check required CI status against **same SHA**, with no writes to production. If protection prevents access, use authorized scoped access; do not disable firewall, authentication, TLS or rate limits.
- [ ] Do not merge or promote an unverified change; obtain owner authorization for production. For documentation-only changes, record that application code did not change and acknowledge a docs merge may still trigger a build.
- [ ] After approved merge, verify production READY and the intended hostname `dishwisher.com` points to the merged commit. Review recent error/fatal runtime log counts. Report observations without sensitive content; keep rollback option in mind.
- [ ] Report exactly what changed, validation evidence, production/preview state and limitations. Update the roadmap with verified checkpoint rather than stale assumptions.
