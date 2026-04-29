---
phase: 03-full-game-mode
plan: "03"
subsystem: ui
tags: [react, zustand, tailwind, vitest]

# Dependency graph
requires:
  - phase: 03-full-game-mode/03-01
    provides: gameStore, useGameActions FSM, dealerPlay engine
  - phase: 03-full-game-mode/03-02
    provides: GameTable component family (DealerArea, PlayerArea, ActionButtons, OutcomeBanner, GameFeedbackBanner)
provides:
  - Symmetric ModeToggle reset — both stores cleared on every mode switch
  - App.tsx integration — GameTable mounted for mode='game', DrillTable for mode='drill'
  - Mode-aware StrategyChart highlight — uses lastFeedback from gameStore in game mode, drillStore feedback in drill mode
  - End-to-end smoke verified: deal → action → dealer reveal → outcome → next hand, split, split aces, natural blackjack, mode toggle reset, chart highlight
affects: [04-stats-and-weak-spots]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Mode-aware highlight source — IIFE in App.tsx selects highlight from drillStore or gameStore depending on current mode
    - Symmetric store reset — ModeToggle clears BOTH stores unconditionally on every mode switch to prevent stale-state carryover

key-files:
  created: []
  modified:
    - src/components/ModeToggle/ModeToggle.tsx
    - src/App.tsx
    - src/hooks/useGameActions.ts
    - src/hooks/useGameActions.test.ts
    - src/hooks/useGameActions.feedback.test.ts

key-decisions:
  - "Bug A: playerHit auto-advances on total >= 21 (was > 21). Covers stuck-21 scenarios in normal play and after split."
  - "Bug B: App.tsx effect on `mode` change redeals when target store is empty — fixes drill->game->drill stuck spinner."
  - "Bug C: useGameActions substitutes 'H' for 'D' when double unavailable; same for 'P'/split. Aligns with Plan 01-02 contract that getCorrectAction returns raw strategy and caller substitutes."
  - "Bug D (dealer blackjack auto-reveal) confirmed as expected Vegas peek behavior; no code change."

patterns-established:
  - "Mode-aware store selection: IIFE returning null for inactive mode keeps StrategyChart stateless and highlight-safe across mode switches"
  - "Symmetric reset pattern: ModeToggle always resets both stores — direction-agnostic, prevents partial-state carryover bugs"

requirements-completed: [MODE-02]

# Metrics
duration: ~25min (including mid-plan UAT fix cycle)
completed: 2026-04-29
---

# Phase 3 Plan 03: Mode Integration and Smoke Summary

**Full-game integration wired via App.tsx GameTable mount, symmetric ModeToggle store reset, mode-aware StrategyChart highlight, and end-to-end UAT smoke (Smokes A-F passed) — three mid-UAT bugs fixed, one dealer-blackjack behavior confirmed as correct Vegas peek**

## Performance

- **Duration:** ~25 min (including mid-checkpoint bug-fix cycle)
- **Started:** 2026-04-29T10:10:00Z
- **Completed:** 2026-04-29
- **Tasks:** 3 (Task 3 was checkpoint:human-verify with mid-cycle fixes)
- **Files modified:** 5

## Accomplishments

- Replaced the Phase 3 placeholder in App.tsx with `<GameTable />`, enabling the full game flow for the first time
- Fixed ModeToggle to reset BOTH stores on every mode switch (was only resetting drillStore — research Pitfall #7)
- Implemented mode-aware StrategyChart highlight: drill mode sources from drillStore feedback, game mode sources from gameStore.lastFeedback; highlight persists through dealer_reveal/dealer_play/outcome phases
- UAT smoke (A-F) surfaced three real bugs; all three fixed, verified, and committed before approval
- Final test count: 102 passing (up from 97 pre-plan; +3 Bug A regression tests, +2 Bug C feedback tests)
- Build: zero TypeScript errors

## Task Commits

Each task was committed atomically:

1. **Task 1: Symmetric mode-toggle reset** - `213c438` (feat)
2. **Task 2: Mount GameTable + mode-aware StrategyChart in App.tsx** - `6291009` (feat)
3. **Task 3: End-to-end manual smoke test** - checkpoint:human-verify (no code files modified)

### Mid-Plan Fix Commits (Bug Fixes Surfaced During UAT)

During the Task 3 smoke checkpoint, the user reported five issues. Three were real bugs, one was confirmed expected behavior, and one was a duplicate:

| Commit | Fix | Surfaced by |
|--------|-----|-------------|
| `d6b4ffa` | Bug A: playerHit auto-advance threshold corrected to `>= 21` (was `> 21`) — prevented 21 being a stuck state after split | Smoke B (split hand) |
| `e6d797c` | Bug B: App.tsx `useEffect` on `mode` redeals when target store is empty — fixed drill→game→drill stuck spinner | Smoke E (mode toggle reset) |
| `7eaceca` | Bug C: useGameActions substitutes 'H' for 'D' when double unavailable; 'H' for 'P' when split unavailable — feedback now shows correct substitute | Smoke A/B (action feedback) |

Bug D ("dealer blackjack revealed before I could act") — confirmed as expected Vegas peek behavior. Dealer peeks on A/10-value upcards per Plan 01-02 contract. No code change.

## Files Created/Modified

- `src/components/ModeToggle/ModeToggle.tsx` - Added useGameStore import and symmetric reset of gameStore on every mode switch
- `src/App.tsx` - Added GameTable import, useGameStore destructure, mode-aware highlightKey IIFE, replaced Phase 3 placeholder with `<GameTable />`, hid drill accuracy counter during game mode
- `src/hooks/useGameActions.ts` - Bug A fix (>= 21 threshold), Bug C fix (D→H / P→H substitution in feedback)
- `src/hooks/useGameActions.test.ts` - Bug A regression tests (+3)
- `src/hooks/useGameActions.feedback.test.ts` - Bug C feedback substitution tests (+2)

## Decisions Made

- **Bug A threshold:** `playerHit` must auto-advance on `total >= 21`, not `> 21`. A player hand totalling exactly 21 after a hit cannot improve and must immediately transition to dealer play. The `> 21` threshold left 21 as a silent dead end after split.
- **Bug B redeal effect:** App.tsx `useEffect([mode])` now triggers `dealNext()` when switching modes and the target store's gameState is null. This closes the drill→game→drill cycle where the spinner never resolved.
- **Bug C substitute contract:** `getCorrectAction` returns the raw strategy table value (D, P, etc.) regardless of availability — established in Plan 01-02. The caller (`useGameActions`) is responsible for substituting when the action is unavailable. This plan enforces that contract in the feedback path (was already enforced in the action-execution path).
- **Bug D non-fix:** Dealer blackjack is auto-revealed under Vegas peek rules — this is correct behavior, not a bug. The plan's `natural` gamePhase handles player naturals; dealer naturals bypass player action entirely. Confirmed per Plan 01-02 "Dealer peek only on A/10-value upcard."

## Deviations from Plan

### Auto-fixed Issues (Mid-UAT Bug Fixes)

**1. [Rule 1 - Bug] playerHit stuck-21: auto-advance threshold off by one**
- **Found during:** Task 3 checkpoint smoke (Smoke B — split hand play)
- **Issue:** `playerHit` only auto-advanced to dealer play when total `> 21` (bust). A hand totalling exactly 21 after a hit was left stuck with no action buttons and no auto-advance.
- **Fix:** Changed condition to `>= 21`. Added 3 regression tests covering: normal hit-to-21, post-split hit-to-21, and hit-to-bust.
- **Files modified:** `src/hooks/useGameActions.ts`, `src/hooks/useGameActions.test.ts`
- **Verification:** 3 new tests green; `npm test` 102/102 passing
- **Committed in:** `d6b4ffa`

**2. [Rule 1 - Bug] Mode switch drill→game→drill left spinner stuck**
- **Found during:** Task 3 checkpoint smoke (Smoke E — mode toggle reset)
- **Issue:** Switching mode triggered the ModeToggle store reset (Task 1) but App.tsx had no effect to re-deal when the newly-active store's gameState was null. GameTable mounted with `gamePhase === 'idle'` but no deal was triggered.
- **Fix:** Added `useEffect` in `App.tsx` keyed on `[mode]` that calls `dealNext()` for the appropriate store when gameState is null after mode switch.
- **Files modified:** `src/App.tsx`
- **Verification:** Manual smoke E re-run; both directions (drill→game and game→drill) now deal fresh hands
- **Committed in:** `e6d797c`

**3. [Rule 1 - Bug] Feedback showed 'D' / 'P' when double/split was unavailable**
- **Found during:** Task 3 checkpoint smoke (Smoke A — basic hand action feedback)
- **Issue:** `useGameActions` feedback path returned the raw strategy value from `getCorrectAction` without substituting for availability. A hand where double was unavailable showed "Correct move: D" instead of "Correct move: H".
- **Fix:** Applied the same D→H and P→H substitution logic in the feedback path that was already present in the action-execution path. Added 2 feedback-specific tests.
- **Files modified:** `src/hooks/useGameActions.ts`, `src/hooks/useGameActions.feedback.test.ts`
- **Verification:** 2 new feedback tests green; `npm test` 102/102 passing
- **Committed in:** `7eaceca`

---

**Total deviations:** 3 auto-fixed bugs (all Rule 1 — incorrect behavior)
**Impact on plan:** All three fixes required for correct game behavior. Bug A would silently strand split hands at 21. Bug B broke mode-toggle usability. Bug C violated the established action-substitution contract. No scope creep — all changes are within the files touched by Tasks 1 and 2.

## Issues Encountered

- UAT smoke surfaced 5 reported issues. Three were genuine bugs (fixed above). One (Bug D, dealer blackjack reveal) was expected Vegas peek behavior confirmed by prior plan contracts. The fifth was a duplicate report of Bug A observed in a different scenario.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Phase 3 goal achieved: full game mode playable end-to-end with correct dealer behavior, outcomes, split, natural blackjack, and mode toggle
- All four Phase 3 success criteria from ROADMAP verified via manual smoke
- MODE-02 requirement complete
- Phase 2 (drill mode) untouched — FeedbackBanner.tsx unchanged
- Ready for Phase 4: stats persistence and weak-spot tracking (STAT-01 through STAT-04)
- Phase 4 note: accuracy counter is currently hidden in game mode (mode === 'drill' guard added in Task 2) — Phase 4 will wire game-mode stats via a separate gameStore accuracy slice

---
*Phase: 03-full-game-mode*
*Completed: 2026-04-29*
