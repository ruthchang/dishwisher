# DishWisher — regression history and acceptance contracts

Curated from reported issues and verified changes as of 2026-12-19. Reproduce and add targeted coverage when a regression recurs. Automated Linux WebKit/mobile viewport tests are not physical iOS acceptance.

| Prior issue / decision | Expected behavior | Relevant source or test |
|---|---|---|
| Friend-recommended wishes missing from main dishes | Pending cuisine and restaurant wishes visible among other dishes and Want to try; private general dishes shown to owner | `collection-dishes.ts`, `api/data/route.ts`, `collection-dishes.test.mjs`, API/browser tests in PR #17 |
| Refresh after editing a wish in General dishes | Rename a pending wish through Manage wish with friend filters active. Discover and Want to try must show the edited name once, retain the recommendation and rating, and hide the wish after logout. | `tests/browser.spec.mjs` friend wishes scenario |
| Duplicate wishes when linked | Explicit link collapses into real card; actual ratings retained, friend recommendation/notes carried over; missing link still leaves pending wish; name similarity alone is not a link | `collection-dishes.test.mjs`; unified collection API test |
| Opinion filters omitted wishes or behaved inconsistently | Specific friend, endorsement, high rating and recommended-unrated filters accurately use explicit friend opinion on actual and pending cards | `page.tsx`, browser tests for mobile discovery and friend wishes |
| Cannot remove friend opinion | Editing/clearing should distinguish recommendation, numerical rating and notes; preserve independent fields; owner-only mutation | `FriendRatingEditor.tsx`, `api/friends/ratings`, recommendation lifecycle tests |
| Friend rating implied recommendation / missing rating treated as score | Boolean endorsement and optional rating can be independently set/cleared; “Not yet rated” remains distinct; no inferred historical endorsements | PR #14, functional test lifecycle, browser recommendation vs rating filters |
| Friend page hard to navigate | Search/sorted profiles, counts, opinion filter, details and restaurant navigation are actionable; empty states and refresh work | PR #15/#16; `FriendRecommendations.tsx`, `tests/browser.spec.mjs` |
| Private recommendations/general wishes exposed to another user or logout | Owner-scoped API read/write, anonymous and other-account test isolation, clear private collection state on logout | `api/data/route.ts`, auth and friend routes, API/browser tests |
| Add/edit or save failure, preference state lost on reload | Authenticated dish lifecycle and bookmark controls work after refresh; actions use real dish IDs only, pending wishes use wish endpoints | PR #8, mobile create/edit tests, preference handlers |
| Restaurant search failed or returned ambiguous names | Google Places primary with Geoapify fallback; display street/city, use permitted location bias, preserve manual entry, distinguish branches | `api/restaurants/search/route.ts`, restaurant label/manage flows; physical location/provider QA as needed |
| Menus cluttered / dish tabs confusing | Collapsed menus by default; Dishes and Menus retain collection content appropriately; navigation and concise Add chooser remain usable at small viewports | `MenuView.tsx`, `page.tsx`, mobile browser checks |
| iOS shortcut/favicon not using site icon | Preserve site icon assets and home-screen presentation; physical iPhone smoke test as needed | app icon assets, manifest/metadata, current production |
| CI browser auth / 403 / dependency blockers | Pin runner, use local HTTPS for secure production cookies, test isolated PostgreSQL, use approved protection access; never weaken production rules or trust arbitrary certificates | `.github/workflows/functional.yml`, `https-proxy.mjs`, dependency audit workflow |

## Verification history

PR #17 (Dec 17 Pacific): collection helper 4/4, Vercel preview build and dependency audit successful; API 2/2 and browser 8/8, including unified friend wishes in Chromium/WebKit. Merged to `aa988177`; Vercel production confirmed READY. Earlier PR details in Git history/PRs may predate completed checks. New changes require their own evidence.

## Personal recommendation coverage

The restaurant form regression checks five stars plus a recommendation, editing, reload, removing the endorsement while retaining the score, recommending again from the review page, and lowering the rating without losing the endorsement. Functional coverage checks recommendation-only saves, anonymous and second-account isolation, and private general dishes.

## Photo upload failures

A browser “Load failed” during the direct PUT cannot establish whether CORS or storage rejected the request. The pinned AWS SDK also generated a CRC32 for an empty body when presigning without a checksum. Send prepared JPEGs and GIFs up to 4 MiB through the authenticated app route. Larger files through 5 MiB still need a direct PUT with the actual file checksum and a permitted browser origin. Keep provider details out of user-facing errors.

The browser regression simulates a failed library upload followed by a camera retry. API tests cover session and media type checks. Verify real storage and iPhone behavior separately using an approved test environment.

## Top Pick stamp

The collection API joins the two existing unique account/dish records. The API regression covers mismatched accounts, repeated saves, withdrawal, rating changes, anonymous totals and owner-only general dishes. Browser checks cover the personal controls and the visible count. Inspect the single ink ring and curved text on a narrow screen in both Dishes and Menus. Verify the count fits on light and dark backgrounds.

The menu button tests cover cancellation, addition, reload and removal at 320px, anonymous mutation rejection, duplicate updates, account boundaries and preservation of review text and ratings. Zero picks hides the stamp while leaving the button available.
