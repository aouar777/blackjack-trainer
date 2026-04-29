---
phase: 03-full-game-mode
plan: 01
subsystem: engine, store, hooks
tags: [zustand, vitest, typescript, game-fsm, blackjack-engine]

# Dependency graph
requires:
  - phase: 02-drill-mode-and-feedback
    provides: useDrillActions hook pattern, drillStore no-actions pattern, getExplanation/getCorrectAction, Feedback type shape

provides:
  - dealerPlay with corrected S17 while-loop (while total < 17)
  - useGameStore: Zustand store with gamePhase/gameState/feedbackHistory/lastFeedback, no internal actions
  - useGameActions: dealNext + submitAction hook driving deal→player_turn→dealer_reveal→outcome FSM
  - DEALER_HIT_DELAY_MS=400 constant for pacing and testability
  - GameModePhase type (idle/player_turn/dealer_reveal/dealer_play/outcome/natural)
  - GameFeedback interface (handIndex, isCorrect, correctAction, playerAction, explanation)
  - Regression tests: hard 17 stands, hard 5 hits to 17+
  - Hook FSM tests: natural no-op, dealer sequence, split advance, outcome no-op, seeded natural detection

affects: [03-02-ui-game-table, 03-03-ui-outcome-and-feedback]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "gameStore follows drillStore no-internal-actions pattern — hook updates via useGameStore.setState()"
    - "FSM phase split: engine GamePhase (idle/dealing/player_turn/dealer_turn/resolving) vs UI GameModePhase (idle/player_turn/dealer_reveal/dealer_play/outcome/natural)"
    - "DEALER_HIT_DELAY_MS constant at module level; vi.useFakeTimers() for test control"
    - "dealNext preserves shoe across hands via useGameStore.getState().gameState?.shoe"
    - "submitAction checks newEngineState.phase === 'dealer_turn' as single guard for all terminal transitions (stand, bust, double, split-ace auto-advance)"

key-files:
  created:
    - src/store/gameStore.ts
    - src/store/__tests__/gameStore.test.ts
    - src/hooks/useGameActions.ts
    - src/hooks/__tests__/useGameActions.test.ts
  modified:
    - src/engine/gameState.ts
    - src/engine/__tests__/gameState.test.ts

key-decisions:
  - "S17 fix: replace while(total<17 || (total===17 && !isSoft)) with while(total<17) — correct S17 semantics, removes latent refactor trap"
  - "gameStore separate from drillStore — gamePhase needs dealer_reveal/dealer_play/outcome/natural states not in drillPhase"
  - "Game mode shows naturals (gamePhase='natural') unlike drill mode which skips them — opposite behavior is intentional"
  - "runDealerPlay is a private function inside useGameActions module, not returned to hook consumers"
  - "gameStore.test.ts uses double cast (as unknown as Record<string, unknown>) to satisfy TypeScript verbatimModuleSyntax strict check for function key scan"

patterns-established:
  - "Pattern: Hook-only FSM updates — store is plain state, all transitions happen in useGameActions"
  - "Pattern: Seeded shoe testing — inject Card[] at end of shoe array to control dealCard() output without mocking"

requirements-completed: [MODE-02]

# Metrics
duration: 5min
completed: 2026-04-29
---

# Phase 3 Plan 01: Logic Foundation for Full Game Mode Summary

**S17 engine bug fixed, gameStore with typed FSM phases created, and useGameActions hook driving the full deal→player_turn→dealer_reveal→outcome flow — all verified by 97 vitest tests (88 preserved + 9 new)**

## Performance

- **Duration:** 5 min
- **Started:** 2026-04-29T09:57:02Z
- **Completed:** 2026-04-29T10:02:00Z
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments

- Fixed latent S17 while-loop bug in dealerPlay (was `total<17 || (total===17 && !isSoft)`, now simply `while (total < 17)`) with two new regression tests
- Created gameStore (Zustand v5, no internal actions) with GameModePhase union, GameFeedback interface, and 2 shape-verification tests
- Built useGameActions hook orchestrating the complete game FSM: dealNext handles natural short-circuit, submitAction dispatches engine calls, records per-hand feedback, and triggers dealer sequence via setTimeout; 5 FSM tests covering natural no-op, stand→outcome, split advance, outcome no-op, and seeded natural detection

## Task Commits

1. **Task 1: Fix dealerPlay S17 while-loop and add regression tests** - `a42e8d7` (fix)
2. **Task 2: Create gameStore and verify initial shape** - `d837b91` (feat)
3. **Task 3: Build useGameActions hook with FSM tests** - `2b2e758` (feat)

**Plan metadata:** (docs commit follows)

## Files Created/Modified

- `src/engine/gameState.ts` - S17 while-loop corrected; `isSoft` removed from dealerPlay loop
- `src/engine/__tests__/gameState.test.ts` - Added 2 regression tests: hard 17 stands, hard 5 hits to >=17
- `src/store/gameStore.ts` - New Zustand store with GameModePhase, GameFeedback, useGameStore
- `src/store/__tests__/gameStore.test.ts` - 2 tests: initial state shape, no built-in action functions
- `src/hooks/useGameActions.ts` - New hook: dealNext + submitAction + runDealerPlay + DEALER_HIT_DELAY_MS
- `src/hooks/__tests__/useGameActions.test.ts` - 5 FSM tests with fake timers and seeded shoe

## Decisions Made

- S17 fix is semantically equivalent at runtime (accidental correctness via inner break) but correct by design now — the old condition was a latent bug
- gameStore intentionally separate from drillStore — the FSM needs `dealer_reveal`, `dealer_play`, `outcome`, and `natural` states absent from `drillPhase`
- Game mode does NOT skip naturals unlike drill mode — game mode shows every hand outcome including blackjack
- `runDealerPlay` is kept private inside the module (not exposed by the hook) — it's an implementation detail of the dealer sequence
- TypeScript verbatimModuleSyntax strict check required `as unknown as Record<string, unknown>` double cast in the store test

## Deviations from Plan

None — plan executed exactly as written. The TypeScript type assertion fix (`as unknown as`) was flagged by `npm run build` and corrected inline during Task 3 as a Rule 1 auto-fix (build error).

### Auto-fixed Issues

**1. [Rule 1 - Bug] TypeScript strict cast in gameStore.test.ts**
- **Found during:** Task 3 verification (`npm run build`)
- **Issue:** `useGameStore.getState() as Record<string, unknown>` caused TS2352 — types don't sufficiently overlap
- **Fix:** Changed to `as unknown as Record<string, unknown>` (standard TypeScript escape hatch)
- **Files modified:** `src/store/__tests__/gameStore.test.ts`
- **Verification:** `npm run build` produces zero TypeScript errors
- **Committed in:** `2b2e758` (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - TypeScript build error)
**Impact on plan:** Minor — single line fix, no behavior change, test assertions unchanged.

## Issues Encountered

None beyond the TypeScript cast noted above.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- 03-02 (GameTable UI) and 03-03 (OutcomeBanner) can build against a verified, typed contract:
  - `useGameStore` exposes `gamePhase`, `gameState`, `feedbackHistory`, `lastFeedback`
  - `useGameActions()` returns `{ dealNext, submitAction }`
  - `GameModePhase` union fully typed for conditional rendering
  - `GameFeedback` interface typed for FeedbackBanner/GameFeedbackBanner props
  - All 97 vitest tests green; build clean

---
*Phase: 03-full-game-mode*
*Completed: 2026-04-29*

## Self-Check: PASSED

All created files verified present. All 3 task commits verified in git log (a42e8d7, d837b91, 2b2e758). 97 tests passing. Zero TypeScript build errors.
