---
phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation
plan: 04
subsystem: ui
tags: [react, typescript, tailwind, animation, card, drill-mode]

# Dependency graph
requires:
  - phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation
    plan: 02
    provides: Shared Card component at src/components/Card/Card.tsx with isNew/animationDelayMs props; banner-slide-in keyframe in src/index.css

provides:
  - DrillTable using shared Card component for dealer upcard and player hand with fanned deal-in animation
  - Drill action buttons with hover/active/disabled polish matching game-mode buttons
  - FeedbackBanner with banner-slide-in animation on mount

affects:
  - Drill mode visual experience (all drill sessions)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - prevHandCountRef pattern for isNew detection — tracks previous card count across renders, resets to 0 on dealing-state early return
    - baseBtn constant for shared polished button classes — DRY across 4 action buttons
    - banner-slide-in class on component root for per-mount animation

key-files:
  created: []
  modified:
    - src/components/DrillTable/DrillTable.tsx
    - src/components/FeedbackBanner/FeedbackBanner.tsx

key-decisions:
  - "prevHandCountRef resets to 0 in the dealing-state early return — ensures all cards animate in on new hand deal"
  - "No active hand ring in drill mode — single-hand drill uses ring-1 ring-gray-200 (inactive game-mode styling) per CONTEXT.md locked decision"
  - "baseBtn constant matches game-mode button polish exactly — hover:scale-105, active:scale-95, disabled:pointer-events-none"
  - "FeedbackBanner rounded-lg upgraded to rounded-xl for Phase 5 visual consistency"

# Metrics
duration: 2min
completed: 2026-04-29
---

# Phase 5 Plan 04: Drill Mode Polish — Shared Card Component + Animated Buttons + Banner Summary

**Drill mode upgraded to match game-mode visual polish: shared Card component with fanned deal-in stagger, polished action buttons with hover/active states, and slide-in FeedbackBanner**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-04-29T12:29:09Z
- **Completed:** 2026-04-29T12:30:49Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- Replaced all inline `<span>` card renders in `DrillTable` with the shared `<Card>` component (dealer upcard + player hand)
- Added fanned overlapping layout (`[&>*+*]:-ml-6 sm:[&>*+*]:-ml-8`) and deal-in animation stagger via `isNew` + `animationDelayMs={Math.max(0, i - prevCount) * 150}`
- Added `prevHandCountRef` to track previous card count so new cards animate in but existing cards do not re-animate
- Upgraded all four action buttons with `baseBtn` polish constant: `hover:scale-105`, `active:scale-95`, `disabled:opacity-40 disabled:pointer-events-none`, `motion-reduce:` overrides
- Added `banner-slide-in` class to `FeedbackBanner` root element; updated `rounded-lg` to `rounded-xl` for consistency

## Task Commits

Each task was committed atomically:

1. **Task 1 + Task 2: Drill mode polish (DrillTable + FeedbackBanner)** - `f77bac8` (feat)

## Files Created/Modified

- `src/components/DrillTable/DrillTable.tsx` - Replaced inline span cards with `<Card>`, added prevHandCountRef, polished buttons
- `src/components/FeedbackBanner/FeedbackBanner.tsx` - Added `banner-slide-in` class and `rounded-xl`

## Decisions Made

- `prevHandCountRef` resets to 0 inside the dealing-phase early return so each new hand's cards all animate in from scratch (rather than treating them as pre-existing cards)
- Drill mode has no active hand ring (single hand only) — follows the locked CONTEXT.md decision to use inactive-hand styling (`ring-1 ring-gray-200`) rather than the game-mode active-ring glow
- Button palette kept consistent with game mode: red=Hit, green=Stand, amber=Double, blue=Split — same affordance across both modes

## Deviations from Plan

None — plan executed exactly as written. Both tasks committed together since they were verified in a single build+test run and constitute one coherent feature delivery.

## Issues Encountered

None. Build and tests clean on first attempt. All 130 tests remain green.

## User Setup Required

None.

## Next Phase Readiness

Phase 5 is complete. All four plans (05-01 through 05-04) have been executed:
- 05-01: Dealer engine refactor with per-card animation pacing
- 05-02: Shared Card component + CSS animation classes
- 05-03: GameTable integration (DealerArea + PlayerArea using Card)
- 05-04: Drill mode integration (DrillTable + FeedbackBanner polish)

---
*Phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation*
*Completed: 2026-04-29*
