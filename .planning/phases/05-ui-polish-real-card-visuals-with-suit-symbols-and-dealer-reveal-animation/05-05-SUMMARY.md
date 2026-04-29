---
phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation
plan: 05
subsystem: ui
tags: [react, animation, css, testing, smoke]

# Dependency graph
requires:
  - phase: 05-04-ui-polish
    provides: drill-mode Card integration + banner-slide-in (all 4 integration sites using shared Card)
provides:
  - Final verified integration of Phase 5 UI polish across both game and drill modes
  - Stable React key strategy via cardId WeakMap helper
  - StrictMode-safe prevCardsRef mutation pattern using useEffect
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "cardId WeakMap helper for stable per-object React keys (prevents component reuse / animation identity loss)"
    - "prevCardsRef mutations deferred to useEffect (StrictMode-safe reference tracking)"

key-files:
  created: []
  modified:
    - src/components/GameTable/DealerArea.tsx
    - src/components/GameTable/PlayerArea.tsx
    - src/components/GameTable/OutcomeBanner.tsx
    - src/components/DrillTable/DrillTable.tsx
    - src/hooks/useCardId.ts

key-decisions:
  - "Plan 05-05: Card React keys MUST be stable per Card object — use cardId WeakMap helper. Positional keys (key={i}) cause React to reuse components and break per-card mount animations."
  - "Plan 05-05: Component refs that derive from props (e.g. prevCardsRef tracking previous cards array) MUST be mutated in useEffect, never during render. StrictMode's double-render-invocation pollutes the value otherwise."
  - "Plan 05-05: Visual smoke testing required two iterations — Phase 5 polish was UX-blind to React-internals concerns until live testing surfaced them."

patterns-established:
  - "Stable identity keys: whenever a CSS mount animation must fire once per Card object, key the JSX element with a WeakMap-derived id rather than array index"
  - "Ref-from-prop safety: refs that track previous prop values (for isNew detection) must be written in useEffect, not during the render body"

requirements-completed: []

# Metrics
duration: ~25min
completed: 2026-04-29
---

# Phase 05 Plan 05: Final Integration Smoke Summary

**Full-suite audit (130 tests, clean build, grep audits) plus human smoke that surfaced and fixed React key + StrictMode animation bugs across all four Card integration sites**

## Performance

- **Duration:** ~25 min (including two smoke iterations)
- **Started:** 2026-04-29T~12:35Z
- **Completed:** 2026-04-29T~13:00Z
- **Tasks:** 2
- **Files modified:** 5 (4 integration sites + cardId helper)

## Accomplishments

- All 130 tests passing; `npm run build` clean with no TypeScript or bundle errors
- Grep audits confirmed zero inline `card.rank/card.suit` span renders remaining; all four integration sites use shared `<Card>` component
- 4 visual animation bugs surfaced by live smoke and fixed mid-plan (React key reuse + StrictMode ref mutation)
- Human reviewer confirmed approval after second smoke iteration

## Task Commits

Each task was committed atomically:

1. **Task 1: Final automated suite** — pre-existing green (tests + build + grep audits all passed)
2. **Task 2: Human smoke (first iteration)** — surfaced 4 visual bugs; 5 fix commits applied; second iteration approved

**Mid-plan fix commits:**

| Hash | Description |
|------|-------------|
| `931cf76` | feat(05-05): add cardId WeakMap helper for stable React keys |
| `61db08b` | fix(05-05): use cardId keys and reference-based isNew in DealerArea |
| `761266c` | fix(05-05): use cardId keys and reference-based isNew in PlayerArea |
| `77be84f` | fix(05-05): use cardId keys in OutcomeBanner and DrillTable |
| `ac6f404` | fix(05-05): move prevCardsRef mutation to useEffect (StrictMode-safe) |

## Files Created/Modified

- `src/hooks/useCardId.ts` — WeakMap-based stable id helper; returns a numeric id for any Card object, minting one on first access
- `src/components/GameTable/DealerArea.tsx` — switched from positional `key={i}` to `key={cardId(card)}`; `isNew` computed via ref comparison not index
- `src/components/GameTable/PlayerArea.tsx` — same cardId key + ref-based isNew pattern; prevCountsRef mutation moved to useEffect
- `src/components/GameTable/OutcomeBanner.tsx` — cardId keys on outcome card renders
- `src/components/DrillTable/DrillTable.tsx` — cardId keys on drill-hand card renders

## Decisions Made

- Card React keys must be stable per Card object. Positional keys (`key={i}`) cause React to reuse the existing Card DOM node when hand length stays the same, so the CSS mount animation never fires. A WeakMap helper (`cardId`) mints a unique integer per object reference without mutating the card itself.
- `prevCardsRef` (and equivalent refs tracking previous card arrays) must be mutated inside a `useEffect`, not in the render body. React StrictMode double-invokes the render function in development; a render-body mutation fires twice, wiping the ref before the component commits, which makes all cards appear `isNew` on every render.
- Visual smoke testing required two iterations. The Phase 5 plans correctly handled CSS/animation architecture but were UX-blind to React-internals edge cases (key stability, StrictMode) that only surface under live browser rendering.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed positional React keys preventing CSS mount animations**
- **Found during:** Task 2 (human smoke — first iteration)
- **Issue:** All four integration sites used `key={i}` (array index). When a new hand was dealt with the same number of cards, React reused the existing Card DOM nodes instead of unmounting/remounting them, so the deal-in `@keyframes` never fired.
- **Fix:** Created `src/hooks/useCardId.ts` (WeakMap helper) and replaced all `key={i}` with `key={cardId(card)}` across DealerArea, PlayerArea, OutcomeBanner, DrillTable.
- **Files modified:** `src/hooks/useCardId.ts`, `src/components/GameTable/DealerArea.tsx`, `src/components/GameTable/PlayerArea.tsx`, `src/components/GameTable/OutcomeBanner.tsx`, `src/components/DrillTable/DrillTable.tsx`
- **Verification:** Cards animate in on every new deal in both game mode and drill mode; confirmed by human reviewer
- **Committed in:** `931cf76`, `61db08b`, `761266c`, `77be84f`

**2. [Rule 1 - Bug] Fixed StrictMode double-render corrupting isNew detection**
- **Found during:** Task 2 (human smoke — first iteration; all cards showed as new on every render)
- **Issue:** `prevCardsRef.current = cards` was written in the render body. React StrictMode double-invokes render in development, so the ref was updated to the current value before the comparison could evaluate which cards were genuinely new.
- **Fix:** Moved `prevCardsRef.current = cards` into a `useEffect` (runs after commit, once per render cycle).
- **Files modified:** `src/components/GameTable/DealerArea.tsx`, `src/components/GameTable/PlayerArea.tsx`
- **Verification:** `isNew` correctly identifies only cards absent from the previous committed render; confirmed by human reviewer
- **Committed in:** `ac6f404`

---

**Total deviations:** 2 auto-fixed (both Rule 1 — bugs surfaced by live smoke)
**Impact on plan:** Both fixes necessary for correct animation behavior. No scope creep. Plan 05-05 was explicitly designed to find these issues via human verification.

## Issues Encountered

- Smoke required two full passes. First pass surfaced both React key and StrictMode ref bugs simultaneously. Both were diagnosed and fixed in a single fix batch (5 commits), then second smoke pass approved. No further issues.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Phase 5 (UI Polish) is fully complete. All 5 plans executed and human-approved.
- 130 tests passing, clean build, all four integration sites use shared `<Card>` component.
- React key and StrictMode patterns established as project conventions for future animated list rendering.
- Phase 4 (Stats and Weak Spots) is the remaining planned milestone — no blockers.

---
*Phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation*
*Completed: 2026-04-29*
