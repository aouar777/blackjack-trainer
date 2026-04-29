---
phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation
plan: 02
subsystem: ui
tags: [react, typescript, css, animation, tailwind, card, 3d-flip]

# Dependency graph
requires:
  - phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation
    provides: Wave 1 dealer engine refactor with dealerDrawOne, dealerShouldHit, cancelDealerTimer, and dealer_play phase activation

provides:
  - Shared Card component at src/components/Card/Card.tsx with face-up/face-down rendering
  - 3D rotateY flip via CSS classes (card-flip-container, card-flip-inner, is-face-down)
  - Deal-in slide animation keyframe (card-deal-in, 240ms cubic-bezier)
  - Banner slide-in animation keyframe (banner-slide-in, 300ms)
  - prefers-reduced-motion CSS block disabling all Phase 5 animations
  - 16 Card render tests via react-dom/server (Pattern B — no RTL dependency)

affects:
  - 05-03 DealerArea integration (consumes Card component with faceDown prop for hole-card flip)
  - 05-04 PlayerArea/DrillTable integration (consumes Card component with isNew/animationDelayMs for stagger)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - CSS 3D flip pattern with preserve-3d + backface-visibility on both faces (no overflow:hidden)
    - deal-in keyframe with fixed-coordinate translate origin (not DOM-to-DOM layoutId)
    - renderToStaticMarkup Pattern B for testing components without jsdom/RTL
    - animationDelayMs as inline style for stagger (pure CSS, no JS animation library)

key-files:
  created:
    - src/components/Card/Card.tsx
    - src/components/Card/__tests__/Card.test.tsx
  modified:
    - src/index.css

key-decisions:
  - "Pattern B (react-dom/server renderToStaticMarkup) for tests — @testing-library/react not installed, no new deps allowed"
  - "No overflow:hidden on card-flip-container or Card wrapper — explicit comment in CSS as guard"
  - "-webkit-backface-visibility: hidden on both .card-face and .card-back — Safari 3D flip requirement"
  - "Card back: indigo gradient + geometric SVG pattern (no branded text, purely geometric)"
  - "animationDelayMs set as inline style (not class) — enables per-card stagger from caller without CSS specificity conflicts"
  - "Component is purely presentational — zero store reads, no engine logic imports except Suit/Rank types"

patterns-established:
  - "Pattern: CSS 3D flip — preserve-3d on inner, backface-visibility hidden on both faces, border-radius on faces not container"
  - "Pattern: Card component uses data-* attributes (data-rank, data-suit, data-face-down) for test queries without relying on visible text"
  - "Pattern: renderToStaticMarkup for server-side render tests in node test environment (no jsdom required)"

requirements-completed: []

# Metrics
duration: 5min
completed: 2026-04-29
---

# Phase 5 Plan 02: Shared Card Component + CSS Animation Classes Summary

**Purely presentational Card component with 3D rotateY flip, deal-in slide keyframe, and prefers-reduced-motion overrides — zero visible app changes, ready for Wave 3 integration**

## Performance

- **Duration:** ~5 min
- **Started:** 2026-04-29T12:22:51Z
- **Completed:** 2026-04-29T12:27:00Z
- **Tasks:** 3
- **Files modified:** 3 (1 modified, 2 created)

## Accomplishments
- Added full CSS 3D flip infrastructure to `src/index.css`: `.card-flip-container` (perspective 800px, no overflow:hidden), `.card-flip-inner` (preserve-3d, 400ms transition), `.is-face-down` toggle, `.card-face`/`.card-back` with `-webkit-backface-visibility`
- Created `src/components/Card/Card.tsx`: purely presentational, renders face-up (rank + suit glyph + color) and face-down (indigo gradient + SVG pattern) with 3D flip toggled by `faceDown` prop
- Added 16 render tests via `react-dom/server` — all pass; full suite grows from 114 to 130 tests green

## Task Commits

Each task was committed atomically:

1. **Task 1: Add global @keyframes and 3D flip CSS** - `6459e6f` (feat)
2. **Task 2: Create the shared Card component** - `e2144bf` (feat)
3. **Task 3: Add Card render tests** - `cda3857` (test)

## Files Created/Modified
- `src/index.css` - Added 3D flip classes, card-deal-in + banner-slide-in keyframes, prefers-reduced-motion block
- `src/components/Card/Card.tsx` - New shared Card component (purely presentational)
- `src/components/Card/__tests__/Card.test.tsx` - 16 render tests via renderToStaticMarkup

## Decisions Made
- Used `react-dom/server` `renderToStaticMarkup` (Pattern B) for tests because `@testing-library/react` is not installed and the plan constrains "no new npm dependencies"
- Wrote explicit comment in `index.css` inside `.card-flip-container` documenting why `overflow: hidden` must never be added — guards the Safari 3D context requirement for all future maintainers
- Card back uses an indigo gradient + minimal geometric SVG (cross/grid pattern) — no branded text, tasteful, matches CONTEXT.md "minimal logo or pattern" discretion

## Deviations from Plan

None - plan executed exactly as written. Pattern B (renderToStaticMarkup) was specified as the correct fallback in the plan itself when RTL is absent.

## Issues Encountered
None. Build and tests clean on first attempt.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- `Card` component ready for consumption at `src/components/Card/Card.tsx`
- CSS classes `card-flip-container`, `card-flip-inner`, `is-face-down`, `card-face`, `card-back`, `card-deal-in`, `banner-slide-in` all defined in `src/index.css`
- 05-03 (DealerArea refactor): replace inline `<span>` with `<Card faceDown={!holeRevealed}>` — the 3D flip will trigger automatically when `faceDown` toggles
- 05-04 (PlayerArea/DrillTable refactor): use `isNew` + `animationDelayMs={index * 150}` for deal-in stagger
- No new npm dependencies added; no existing tests broken

---
*Phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation*
*Completed: 2026-04-29*
