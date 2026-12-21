# DishWisher — product and design decisions

Curated from project development and owner feedback through 2026-12-19; not a chat transcript. Implementation baseline: production commit `aa988177720660953e468d3bfe244721f0115938` (PR #17). Refer to current code and tests for exact implementation.

## Product and presentation

- A dish-centric, multi-user food discovery and personal collection app. Record dishes tried, what to try, favorites, recommendations, restaurants and general cuisine dishes. Friend suggestions matter even when the owner has not tried a dish or chosen a restaurant.
- Keep design simple, clean, restrained and functional; prioritize small mobile screens (including iPhone SE-size viewports), touch targets, and clear navigation. Preserve approved restrained teal/neutral styling and existing site artwork, favicon and iOS home-screen icon. Avoid unnecessary fork/knife iconography and decorative copy.
- Discover, My Collection and Friends are the primary navigation. My Collection organizes Want to try, Favorites, Recommended, Restaurants and General dishes. Dishes and Menus are display modes, not duplicate datasets. Restaurant menus are collapsed by default.
- Keep Add focused: dish at a restaurant, general dish, or restaurant; expose optional details progressively, not oversized forms.
- A community dish average and count, the signed-in user's rating, and friends' opinions are different data. Never present a friend's numerical opinion as a community rating or the owner's rating. Use clear unrated/“Not yet rated” states.

## Unified dishes and wishes (PR #17)

- Discover and Want to try include owner-private pending restaurant and cuisine wishes; general cuisine dishes the user has tried also belong in the signed-in dish list. Personal entries do not become public community dishes just because they are projected into a shared view.
- `src/app/api/data/route.ts` keeps the existing `dishes` payload and adds the personalized `collectionDishes` projection. `src/lib/collection-dishes.ts` is the read-only join and wishlist predicate. Existing rows remain in their original tables; no new schema required for PR #17.
- Pending wishes show their intended dish, location/cuisine, explicit friend recommendation, optional rating and notes, and “Want to try.” Do not invent a community score or send a synthetic wish ID into real-dish rating/edit APIs.
- The original dish appears only once when a wish has an explicit valid link. Preserve friend information, preferring an existing actual dish friend rating when present; an explicit endorsement from either source stays visible. A linked cuisine wish is tried and no longer a separate pending card. A legacy linked restaurant wish remains want-to-try until removed. Do not deduplicate unrelated items merely by matching name.
- Use friend filters (including specific friend, recommendation, high friend rating and unrated by me), search and cuisine filters consistently. Returning from Friends or General dishes should refresh the list. On logout, clear private state. In Menus, keep general dishes and pending wishes accessible without pretending they belong to a restaurant menu.
- Pending cuisine entries are managed via General dishes; unlinked legacy restaurant wishes can be removed via their own wish endpoint. Removal must not delete a linked real dish.

## Friend opinions and restaurant identity

- Independent fields: recommendation (boolean), optional 1–5 rating, optional notes, and a friend profile. Support recommendation-only, rating-only, both, and neither/cleared. Do not infer a recommendation from a historical rating. Preserve names and existing ratings through changes and migration.
- Friends page supports searchable/sorted profiles, independent recommendation/rating counts, opinion filters, links to dish details, editing/removing opinions, and navigating to recommended restaurant entries. Invite/claim workflow must preserve authorization and identity; do not expose other accounts' information.
- Restaurant searches should disambiguate same-name locations by street/city. Current server route tries Google Places when configured, with a monthly reservation cap (4500 at baseline), and a Geoapify fallback. Support manual entry when lookup fails. Prefer location-aware results when available; do not hardcode an assumed current user location. Keep provider attribution and restaurant management behavior.
- Preserve source-specific IDs and addresses; do not merge different restaurant branches solely on the venue name. The older README's Yelp-only description is not current.

## Security and privacy

- This is a public source repository, not a public dataset. All personally owned collection/relationship state is private unless explicitly designed as shared community content. Server routes must authorize account boundaries.
- No production credentials, personal records or raw chat exports belong here. Do not weaken production protections to unblock a preview or automated test.

## Personal recommendations

A signed-in user's own five stars plus an explicit recommendation is their highest endorsement, shown as “Your top pick”. Either field can stand alone. Only the user's own rating counts toward this label. Under My Collection → Recommended, the default descending rating sort places top picks first. Community averages, friend opinions and favorites remain separate. Personal recommendations stay account-scoped.

## Top Pick endorsement stamp

- Approved visual direction: single imperfect dark-teal ink circle, curved TOP PICK lettering and a heart with a live count. No concentric rings or polished badge styling. See [Top Pick design and reference](TOP_PICK_DESIGN.md) for visual and implementation acceptance criteria.

The owner approved a public, anonymous Top Pick total on shared dishes. Count existing and new accounts once per dish when their own rating is exactly five and their own recommendation is active. Ratings and recommendations must belong to the same account. Do not return a list of endorsers. Private general dishes show only the owner's own pick to that owner. Friend opinions, favorites and wishes never add to this count. Zero hides the stamp.

## Compact restaurant menus

Menus are quick ordering guides. The small ink stamp shows the live count only. Keep endorsement actions on dish cards and forms. Show the name, average rating and review count or an unrated state. Expand a row only for available photos and prices. Leave descriptions out of menus. Show one caution per expanded restaurant covering only visible section headings and available prices. Category assignments remain unchanged.
