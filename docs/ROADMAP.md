# DishWisher — roadmap and Codex handoff

## Verified checkpoint — 2026-12-19

- Repo: `ruthchang/dishwisher`, default branch `main`. Production: [dishwisher.com](https://dishwisher.com), Vercel project `dishwisher`. PostgreSQL is hosted by Supabase. Account secrets and database contents are deliberately omitted.
- Latest application commit verified on `main` and the production hostname on 2026-12-19: `aa988177720660953e468d3bfe244721f0115938` (PR [#17](https://github.com/ruthchang/dishwisher/pull/17), squash merged). Vercel reported production READY, matching this SHA. This is an application baseline, not the SHA of later documentation-only commits; recheck at the start of a task.
- PR #17 head `c53704a9074f351c424b6bf80b6eba5818739aa9`: 4/4 local collection-projection tests and strict helper type-check passed; Vercel preview build passed; dependency audit passed; GitHub Functional tests [run 50198420984](https://github.com/ruthchang/dishwisher/actions/runs/50198420984) succeeded (2/2 API test suites and 8/8 Chromium/WebKit browser scenarios). Production READY and no error/fatal runtime log groups observed immediately after release on Dec 17 Pacific. The old PR description is a draft-era snapshot; observed checks and merge are authoritative.
- What changed: friend-recommended wishes and private general dishes now enter the unified Discover/Want-to-try collection, friend filters apply, and explicitly linked wishes are collapsed onto existing dishes. No database migration in #17. Pending cards manage wishes rather than calling real-dish mutation routes.
- User's actual personal records and a physical iPhone were **not** exercised by the automated checks. No assertion that the user has accepted the live UI. Ask for a brief smoke test only if needed; otherwise use disposable data and available cloud/browser tools.

## Earlier milestones

- PR #14: independent recommendation/rating/notes consistently across restaurant and cuisine flows; additive schema changes applied/verified during earlier development. Verify current schema/migrations rather than reapplying historical commands.
- PR #15/#16: Friends search/sort, counts, opinion filters, detail navigation and edit, restaurant collection navigation; merged.
- PR #8: mobile browser regression for actual create/edit/bookmark flows; merged.
- PR #9–#13: dependency auditing and compatible framework/Prisma updates. Prisma 7.10.1 / adapter-pg; security review remains ongoing, not a permanent clean bill of health.

## Code map

| Area | Files / routes |
|---|---|
| Home, navigation, collections, filters | `src/app/page.tsx`, `src/components/DishCard.tsx`, `src/components/MenuView.tsx`, `src/components/FilterPanel.tsx` |
| Unified collection read model | `src/app/api/data/route.ts`, `src/lib/collection-dishes.ts`, `src/data/dishes.ts` |
| Cuisine / restaurant wishes | `src/components/CuisineWishes.tsx`, `src/app/api/cuisine-wishes/route.ts`, `src/app/api/cuisine-dishes/route.ts`, `src/app/api/wishes/route.ts`, `src/app/api/wishes/[id]/route.ts` |
| Friends and opinions | `src/components/FriendRecommendations.tsx`, `src/components/FriendRatingEditor.tsx`, `src/app/api/friends/`, `src/app/dishes/[id]/` |
| Restaurant lookup and entries | `src/app/api/restaurants/search/route.ts`, `src/components/RestaurantEntries.tsx`, `src/components/ManageRestaurants.tsx`, `src/lib/restaurant-label.ts` |
| Auth and persistence | `src/lib/auth.ts`, `src/lib/db.ts`, `prisma/schema.prisma`, `prisma.config.ts` |
| Tests and CI | `tests/collection-dishes.test.mjs`, `tests/functional.mjs`, `tests/browser.spec.mjs`, `tests/https-proxy.mjs`, `.github/workflows/functional.yml` |

## Next steps (not automatic scope expansion)

1. On opening a new Codex task, read AGENTS.md and the four handoff docs; verify git/deployment state and environment setup. Reproduce the current issue before changing code.
2. Continue from PR #17: confirm a wish created or modified in General dishes refreshes in Discover and Want to try, filter behavior, pending management, linked record visibility, and account isolation. If a user reports a missing wish or duplicate, examine source rows and explicit links using test fixtures, not personal production records.
3. Preserve already accepted layout and workflows. Useful follow-up QA if requested: physical iPhone/browser home-screen behavior, small-screen filters and actions, restaurant search location disambiguation, friend opinion removal, and regression checks on add/edit/wish/rating flows.
4. Ask the owner to prioritize additional product features; no unapproved redesign, database project migration or production changes are part of this handoff.

## Latest design handoff — Top Pick stamp (2026-12-19 Pacific)

Owner approved a simplified rubber-stamp imprint: one outer ring, TOP PICK lettering, heart and dynamic numeric count. The approved PNG and design requirements are captured in [TOP_PICK_DESIGN.md](TOP_PICK_DESIGN.md). This is design-reference work only; no runtime implementation, schema change or production release. Next task: inspect actual Top Pick semantics in the current Codex branch, integrate a count-independent stamp using existing rules, test on mobile, and confirm the visual before release.

## Codex environment setup

Use Node 22 (recent patches support type stripping; Node 24 is also suitable for the pure collection tests), npm and a disposable PostgreSQL 16 database with a dedicated local connection URL. Mirror CI, not production. Install the pinned Playwright runner and Chromium/WebKit if end-to-end testing is needed. Never copy production secrets or data into the cloud workspace. Configure any needed integration credentials separately with authorized scoped access. See RELEASE_CHECKLIST.md for commands. If Vercel/Supabase connections are not available inside a Codex task, continue source/tests with local fixtures and report the inventory gap; do not assume connected plugins transfer automatically.

## Local follow-up to PR #17

On the handoff branch baseline `d12db9b`, main and the READY production alias `dishwisher.com` still matched `aa988177`. Local regression coverage now edits a pending wish through General dishes with friend filters active. No stale card reproduced. Application code and schema are unchanged.

Local checks passed for collection projection (4/4), API (2/2) and mobile Chromium (4/4). The setup used Node 22.24, disposable PostgreSQL 16.15 with schema SQL generated by Prisma’s matching WebAssembly engine, Playwright 1.56.1 with system Chromium 156, and a Webpack production build with local Geist fixtures. Network restrictions blocked the standard font fetch and pinned browser downloads. Standard build, WebKit, physical iPhone and candidate preview remain unverified for this follow-up. Repository lint reported 15 errors and 4 warnings outside the changed test. npm audit reported one moderate semver advisory. No release or deployment.

## Personal top picks — local candidate

Branch `feature/personal-top-picks` adds personal recommendations to add/edit and review forms and highlights five-star recommendations. No schema change. Collection 4/4, API 3/3 and mobile Chromium 4/4 passed locally using the setup above. Webpack with local font fixtures passed. The same lint findings remain. Standard build, WebKit, physical iPhone and preview checks remain outstanding. No deployment.

## Release checks for personal top picks

Bundled Geist Sans and Mono from the pinned geist package to avoid fetching fonts during the build. The standard Turbopack build and TypeScript passed locally with Node 22 and Prisma client generation using the existing offline setup. Disposable PostgreSQL 16 checks passed for collection projection (4/4), API (3/3) and system Chromium (5/5). The new 320px test confirms the owner's top pick ranks ahead of a dish with a higher community average. Additional mobile checks at 320, 375 and 390px showed no horizontal overflow. The production dependency audit was clean. The full audit still reported a moderate semver advisory. The local network denied the Playwright WebKit download. WebKit, physical iPhone and hosted preview verification remain pending.

## Top Pick stamp candidate

The count uses existing ratings and explicit recommendations with no migration. Local mobile review at 320 CSS pixels covered cards, expanded menus, light and dark backgrounds and counts of 0, 1, 12 and 137 from disposable data. The production build, four collection tests and five API tests passed. All six Chromium scenarios passed including one rerun after a local socket hangup. Owner visual confirmation and release approval remain pending.

## Compact menu preview

Removed the menu endorsement button and its dedicated endpoint. The ordering view uses a smaller stamp and expandable details. At 320px the sample rows measured 50–61px. Build, focused lint, four collection checks, five API checks and seven Chromium scenarios passed. Section treatment is provisional pending owner review.
