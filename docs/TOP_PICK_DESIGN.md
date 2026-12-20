# Top Pick stamp — approved visual direction

Owner approved this visual reference on 2026-12-19 Pacific: [top-pick-stamp-reference.png](assets/top-pick-stamp-reference.png).

![Approved Top Pick ink stamp reference](assets/top-pick-stamp-reference.png)

## Intent

Show how many Top Picks a dish has using a compact, recognizable DishWisher stamp. This is a stamp of approval for a dish, separate from its average star rating or an ordinary friend-opinion label.

## Accepted visual direction

- One imperfect circular outer ring only. **Do not add inner plate rings**, double/triple outlines, stars, ribbons, cutlery, extra lettering or decorative elements.
- Keep "TOP PICK" curved along the top and one solid heart beneath it, derived from DishWisher's existing heart motif. The count appears as large readable knockout/light text inside the heart.
- Monochromatic dark teal ink (brand color near #0F766E); transparent spaces. The impression should feel hand-pressed, lightly worn, irregular and ink-textured rather than a glossy polished badge or sticker. Keep lettering legible at mobile dish-card size.
- A slight rotation is welcome; avoid excess texture, shadows, 3D effects and busy backgrounds. Preserve the current site logo and favicon; this is a distinct endorsement mark, not a rebrand.
- The reference PNG contains the sample number **12** for visual review. It is not a production-ready fixed-number image. Implement a count-independent base (e.g., recreate the stamp as a reusable component or prepare a blank-heart reference with equivalent texture) and render the actual value in the heart. Do **not** overlay a different count on top of the baked-in 12, or generate a separate raster file for every number.

## Integration guidance

- Suggested placement: a small slightly angled stamp at a corner of the dish card/photo, preserving dish name, existing actions and readability. A busy photo may need the stamp on adjacent clean card space or a subtle accessible backing. Test on mobile (iPhone SE-size viewport), light and dark backgrounds as relevant, and in the existing card/menu layouts. Placement is a proposal rather than final pixel-approved positioning.
- Suggested behavior: do not show a stamp for zero Top Picks; show the current count for positive values and scale/fit multiple digits without overlap. Keep the full count readable/available to assistive technology. An accessible label should convey the full count, e.g. "12 Top Picks".
- Inspect current branch and any existing Top Pick data model and rules before making changes. Do not assume star ratings, favorites, restaurant opinions, private friend recommendations, or the legacy "recommended" flag are equivalent to a Top Pick. If the definition/counting/visibility is not already established, confirm with the owner before adding or migrating a new voting mechanism. Preserve owner scopes, prevent duplicate votes, and never expose private friend records via a public aggregate.
- Use real authorized count data only, not the demo number. Verify count updates, uniqueness and account isolation with disposable test data, and regression-test existing controls. Review at actual display size and seek owner visual confirmation before release.

## Status and handoff

Visual direction approved; dynamic rendering, count semantics and integration are not implemented or verified by this documentation change. Use the reference and instructions as the next design task, respecting AGENTS.md and the release checklist. No production deployment authorized by this document.
