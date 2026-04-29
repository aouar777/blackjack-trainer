---
phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation
plan: 03
subsystem: ui
tags: [react, typescript, tailwind, card, animation, game-table]

# Dependency graph
requires:
  - phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation
    plan: 02
    provides: Shared Card component with faceDown prop, isNew stagger, banner-slide-in keyframe

provides:
  - DealerArea renders real Card components with fan overlap; hole card face-down until dealerHoleCardRevealed
  - PlayerArea renders fanned Card components; active hand has amber glow ring + 1.03x scale
  - ActionButtons with hover:scale-105, active:scale-95, polished disabled state, motion-reduce overrides
  - OutcomeBanner slides in via banner-slide-in; cards ringed green/amber/red per outcome

affects:
  - 05-04 (DrillTable) runs in parallel — GameTable/ changes isolated, no shared file mutations
  - 05-05 smoke test: visual verification of all four components

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Fanned card overlap via Tailwind arbitrary selector [&>*+*]:-ml-6 sm:[&>*+*]:-ml-8
    - prevCountRef tracking for isNew stagger on newly added cards only
    - motion-reduce: Tailwind variants on all scale/transform classes
    - outcomeRingClass helper separate from outcomeColorClass — card ring vs banner background

key-files:
  created: []
  modified:
    - src/components/GameTable/DealerArea.tsx
    - src/components/GameTable/PlayerArea.tsx
    - src/components/GameTable/ActionButtons.tsx
    - src/components/GameTable/OutcomeBanner.tsx

key-decisions:
  - "DOM order (later children paint over earlier) used for fan z-stacking — no inline style zIndex needed"
  - "prevCountRef (not prevCountsRef for dealer) tracks count across renders for isNew gating"
  - "outcomeRingClass is a separate helper from outcomeColorClass — ring goes on Card, colorClass on banner div"
  - "Positional keys i for dealer cards, i-j for player cards per plan constraint (no rank+suit collision risk)"
  - "size=sm on OutcomeBanner cards for compact fit within the banner layout"
  - "baseBtn string constant in ActionButtons.tsx keeps four button JSX DRY"

# Metrics
duration: 3min
completed: 2026-04-29
---

# Phase 5 Plan 03: GameTable Component Refactor — Real Card Visuals, Fan Layout, and UI Polish Summary

**DealerArea + PlayerArea switched from plain text spans to shared Card components with fanned overlap; active-hand amber glow ring; ActionButtons hover/press polish; OutcomeBanner slide-in with outcome-colored card rings**

## Performance

- **Duration:** ~3 min
- **Started:** 2026-04-29T12:29:26Z
- **Completed:** 2026-04-29T12:32:00Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments

- Refactored `DealerArea.tsx`: replaced 3 `<span>` variants with a single `<Card>` per card; hole card (index 1) passes `faceDown={isHoleCard && !holeRevealed}` — triggers the CSS 3D flip when `dealerHoleCardRevealed` toggles true; `prevCountRef` ensures `isNew` only fires on newly added cards (stagger animates deal-in)
- Refactored `PlayerArea.tsx`: fanned layout via `[&>*+*]:-ml-6 sm:[&>*+*]:-ml-8`; active hand gets `ring-2 ring-amber-400 ring-offset-2 ring-offset-gray-50 scale-[1.03] z-10`; inactive split hands dim to `opacity-70`; all scale/ring effects have `motion-reduce:` overrides; `prevCountsRef` tracks per-hand card counts for `isNew` stagger
- Polished `ActionButtons.tsx`: extracted `baseBtn` constant with `hover:scale-105 hover:shadow-md active:scale-95 active:shadow-sm disabled:opacity-40 disabled:pointer-events-none` and full `motion-reduce:` overrides; updated button colors to green-600, amber-500, blue-600 per plan
- Refactored `OutcomeBanner.tsx`: replaced `<span>` card renders with `<Card size="sm">`; added `banner-slide-in` class + per-hand `animationDelay` stagger (80ms per hand); `outcomeRingClass()` adds green/amber/red ring to each card; Next Hand button gets same hover/press polish

## Task Commits

1. **Task 1: Refactor DealerArea + PlayerArea** - `793a619` (feat)
2. **Task 2: Polish ActionButtons + OutcomeBanner** - `310bb3b` (feat)

## Files Created/Modified

- `src/components/GameTable/DealerArea.tsx` — Card-based rendering, fan overlap, prevCountRef, hole-card faceDown
- `src/components/GameTable/PlayerArea.tsx` — Card-based rendering, fan overlap, amber glow ring, prevCountsRef, dimmed inactive hands
- `src/components/GameTable/ActionButtons.tsx` — baseBtn with hover/active/disabled polish and motion-reduce overrides
- `src/components/GameTable/OutcomeBanner.tsx` — Card size=sm, banner-slide-in, outcomeRingClass, polished Next Hand button

## Decisions Made

- DOM natural paint order used for fan z-stacking rather than inline `style={{ zIndex: i }}` — later siblings paint over earlier siblings by default; this is correct for left-to-right fan
- Separate `outcomeRingClass` helper (card ring color) vs existing `outcomeColorClass` (banner background tint) — clean separation of concerns
- `prevCountRef` (single ref for DealerArea) vs `prevCountsRef` (array ref for PlayerArea) — dealer always has one hand; player can split to multiple
- Positional composite key `${i}-${j}` for player cards per plan constraint — avoids rank+suit collision in a 6-deck shoe

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

None. Build and tests clean on first attempt for both tasks.

## User Setup Required

None.

## Next Phase Readiness

- 05-04 (DrillTable parallel plan): unaffected — no shared files touched
- 05-05 smoke test: all four GameTable components now render real Card visuals; visual verification ready
- The CSS `banner-slide-in` keyframe from Plan 02 (`src/index.css`) activates on OutcomeBanner mount
- The CSS 3D flip from Plan 02 activates on DealerArea when `dealerHoleCardRevealed` toggles true

---
*Phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation*
*Completed: 2026-04-29*
