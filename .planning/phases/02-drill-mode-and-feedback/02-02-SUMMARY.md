---
phase: 02-drill-mode-and-feedback
plan: 02
subsystem: ui
tags: [react, typescript, strategy-chart, explanations, feedback]

# Dependency graph
requires:
  - phase: 01-engine-and-strategy
    provides: "classifyHand, getCorrectAction, Card/Hand types"
  - plan: 02-01
    provides: "FeedbackBanner, useDrillActions, drillStore with lastFeedback.explanation field"
provides:
  - "getExplanation(): template-driven contextual explanation for any hand/dealer combination"
  - "getHighlightKey(): HighlightKey derivation matching basicStrategy.ts table structure"
  - "StrategyChart: three color-coded sub-tables (hard/soft/pairs) with cell highlight ring"
  - "Explanation text in FeedbackBanner after every decision"
affects: [03-full-game-mode]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Template dispatch pattern: classifyHand type -> type-specific explanation function"
    - "HighlightKey derivation: pair uses single-card value (not pair total) to match pairs table indexing"
    - "Tailwind ring-2 ring-inset for cell highlight without layout shift"

key-files:
  created:
    - src/data/explanations.ts
    - src/hooks/useStrategyHighlight.ts
    - src/components/StrategyChart/StrategyChart.tsx
  modified:
    - src/hooks/useDrillActions.ts
    - src/components/FeedbackBanner/FeedbackBanner.tsx
    - src/App.tsx

key-decisions:
  - "Template dispatch to pairExplanation/softExplanation/hardExplanation functions — avoids 270 static strings while keeping coverage thorough"
  - "HighlightKey.playerKey for pairs is single-card value (Ace=11, face=10, pip=parseInt) matching pairs table indexing — not pair total"
  - "Highlight only shown during showing_feedback drillPhase — null during awaiting_action to avoid stale highlight on new hand"

requirements-completed: [FEED-03, FEED-04]

# Metrics
duration: 5min
completed: 2026-04-27
---

# Phase 2 Plan 02: Strategy Explanations and Chart Summary

**Template-driven explanation engine and full color-coded strategy chart with per-hand cell highlighting**

## Performance

- **Duration:** ~5 min
- **Started:** 2026-04-27T20:53:00Z
- **Completed:** 2026-04-27T20:57:30Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments

- Built `getExplanation()` in `src/data/explanations.ts` — dispatches to type-specific template functions (hardExplanation, softExplanation, pairExplanation) covering all basic strategy reasoning patterns
- Built `getHighlightKey()` in `src/hooks/useStrategyHighlight.ts` — derives tableType/playerKey/dealerKey from hand classification, with critical pair-key logic (single-card value, not pair total)
- Created `StrategyChart` component with three Tailwind-styled sub-tables (Hard Totals, Soft Totals, Pairs), color-coded H/S/D/P cells, and `ring-2 ring-black ring-inset` highlight on the current hand's cell
- Wired `getExplanation()` into `useDrillActions.submitAction()` replacing the empty string placeholder from Plan 01
- Added explanation rendering in `FeedbackBanner` (italic, `text-sm text-gray-700 mt-2`)
- Integrated `StrategyChart` into `App.tsx` with highlight computed from current game state during `showing_feedback` phase

## Task Commits

1. **Task 1: Create explanation engine and strategy highlight hook** - `4b07684` (feat)
2. **Task 2: Build StrategyChart component and wire into drill loop** - `5211dd1` (feat)

## Files Created/Modified

- `src/data/explanations.ts` — `getExplanation()`: template-driven contextual explanations covering hard/soft/pair hand reasoning
- `src/hooks/useStrategyHighlight.ts` — `getHighlightKey()`: HighlightKey derivation matching basicStrategy.ts table structure
- `src/components/StrategyChart/StrategyChart.tsx` — Three sub-tables with color-coded cells and ring highlight
- `src/hooks/useDrillActions.ts` — Calls `getExplanation()` in `submitAction()`, stores result in `lastFeedback.explanation`
- `src/components/FeedbackBanner/FeedbackBanner.tsx` — Renders `explanation` paragraph below correct/incorrect message
- `src/App.tsx` — Imports StrategyChart and getHighlightKey; computes highlightKey; renders chart below FeedbackBanner

## Decisions Made

- Template dispatch pattern chosen over static lookup map — ~20-30 template functions handle all reasoning scenarios with readable, maintainable code
- Pair playerKey must be single-card value (not pair total) — this is the critical correctness requirement matching `pairs` table indexing in basicStrategy.ts (pair of 5s = key 5, not 10)
- highlightKey is null during `awaiting_action` phase — prevents stale highlight from previous hand appearing while user considers current hand

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Removed unused `rankDisplay` function and `dk` variable**
- **Found during:** Task 1 (build verification)
- **Issue:** TypeScript `TS6133: 'rankDisplay' is declared but its value is never read` and `'dk' is declared but its value is never read` — both caused by code cleanup during template consolidation
- **Fix:** Removed `rankDisplay` function entirely (pair explanations use `dealerDisplay` instead); removed `const dk = dealerKeyNum(dealerUpcard)` from `pairExplanation` (variable was computed but not needed after simplification)
- **Files modified:** src/data/explanations.ts
- **Verification:** `npm run build` passed with zero errors
- **Committed in:** `4b07684` (Task 1 commit — fixed before commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 — unused variable cleanup from TypeScript strict checks)
**Impact on plan:** Zero scope creep — standard TypeScript strictness fix.

## Self-Check: PASSED

Files exist:
- FOUND: src/data/explanations.ts
- FOUND: src/hooks/useStrategyHighlight.ts
- FOUND: src/components/StrategyChart/StrategyChart.tsx

Commits exist:
- FOUND: 4b07684
- FOUND: 5211dd1

Build: PASSED (zero errors)
Tests: PASSED (88/88)

## Next Phase Readiness

- Feedback loop is complete: explanation text + chart with cell highlight after every decision
- StrategyChart is self-contained and accepts `highlight: HighlightKey | null` — easy to integrate elsewhere
- Phase 3 (Full Game Mode) can reuse the ModeToggle integration point already in App.tsx

---
*Phase: 02-drill-mode-and-feedback*
*Completed: 2026-04-27*
