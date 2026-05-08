---
phase: 04-bankroll
plan: 01
subsystem: state-management
tags: [zustand, localStorage, bankroll, testing, vitest]

# Dependency graph
requires:
  - phase: 03-full-game-mode
    provides: HandOutcome type from gameState.ts consumed by creditOutcomes
provides:
  - useBankrollStore (Zustand store with bankroll, currentBet, handBets, settings)
  - useBankrollActions (7 mutation functions: placeBet, deductBetOnDeal, deductSplitBet, deductDoubleBet, creditOutcomes, resetBankroll, updateSettings)
  - Manual localStorage persistence (read on init, subscribe-write on change)
  - 31 unit tests verifying store shape, persistence round-trip, payout math, split insertion
affects:
  - 04-02 (engine integration — consumes useBankrollActions at dealNext/split/double/resolve splice points)
  - 04-03 (UI — consumes useBankrollStore for BankrollChip, BetPicker, SettingsPanel, BustScreen)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "No-actions-in-store: all mutations in hooks (matches gameStore/drillStore convention)"
    - "Manual subscribe-write: useBankrollStore.subscribe writes bankroll+settings to localStorage on every state change"
    - "Window guard in subscribe callback (not wrapping subscribe call) — enables test stubs after module load"
    - "Math.round on bet input; Math.floor on player_blackjack 2.5x payout to prevent half-dollar drift"
    - "deductSplitBet inserts at activeHandIndex+1 to mirror engine playerSplit insertion logic"

key-files:
  created:
    - src/store/bankrollStore.ts
    - src/hooks/useBankrollActions.ts
    - src/store/__tests__/bankrollStore.test.ts
    - src/hooks/__tests__/useBankrollActions.test.ts
  modified: []

key-decisions:
  - "Window guard moved inside subscribe callback (not outside subscribe call) so the subscription fires in tests that stub localStorage after module load"
  - "No zustand/middleware — manual localStorage subscribe pattern per locked decision (no new deps)"
  - "Money as whole-dollar integers end-to-end: Math.round on bet input, Math.floor on 3:2 blackjack payout"
  - "deductSplitBet inserts new bet at activeHandIndex+1 NOT appended — mirrors engine playerSplit (gameState.ts lines 226-235)"
  - "currentBet and handBets are NOT persisted — transient in-flight state that resets on browser refresh (forfeit-on-refresh accepted)"
  - "resetBankroll clears currentBet+handBets but preserves settings — settings survive reset per locked decision"

patterns-established:
  - "Pattern: bankrollStore shape — create<BankrollStore>()(() => buildInitialState()) no actions in store"
  - "Pattern: loadFromStorage merges saved settings on top of DEFAULT_SETTINGS so future fields get sensible defaults"
  - "Pattern: subscribe guard in callback body — typeof window === 'undefined' check inside callback not wrapping register call"

requirements-completed: [BANK-01, BANK-02, BANK-03, BANK-04] # BANK-03 RETRACTED 2026-05-08 by Quick Task 2 — bankroll resets to startingBankroll on each load

# Metrics
duration: 4min
completed: 2026-04-29
---

# Phase 4 Plan 01: Bankroll Data Layer Summary

**Zustand bankrollStore with manual localStorage hydration and useBankrollActions hook covering all seven bet mutations (place/deduct/split/double/credit/reset/settings), fully unit-tested across all six HandOutcome values and multi-split index alignment**

## Performance

- **Duration:** ~4 min
- **Started:** 2026-04-29T16:54:52Z
- **Completed:** 2026-04-29T16:58:12Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments

- Created `bankrollStore.ts` with `BankrollSettings` + `BankrollStore` interfaces, `STORAGE_KEY`, `DEFAULT_SETTINGS`, `loadFromStorage`, `buildInitialState`, and a manual subscribe-write persisting `bankroll+settings` to localStorage on every change
- Created `useBankrollActions.ts` exporting 7 mutation functions with all payout math (Math.floor on player_blackjack 3:2, Math.round on bet input, split insertion at activeHandIndex+1)
- 31 new tests (bankrollStore: 6, useBankrollActions: 25) all pass; 130 prior tests stay green (161 total)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create bankrollStore with localStorage hydration** - `7882fbf` (feat)
2. **Task 2: Create useBankrollActions hook with all mutations** - `27c750a` (feat)
3. **Task 3: Write store + actions tests covering BANK-01..04** - `cbe54bb` (test)

## Files Created/Modified

- `src/store/bankrollStore.ts` — BankrollSettings + BankrollStore interfaces, useBankrollStore hook, manual localStorage hydration + subscribe-write
- `src/hooks/useBankrollActions.ts` — 7 mutation functions; all bankroll math lives here
- `src/store/__tests__/bankrollStore.test.ts` — 6 tests: default hydration, localStorage round-trip, partial settings merge, persistence, exclusion of in-flight state, invalid JSON fallback
- `src/hooks/__tests__/useBankrollActions.test.ts` — 25 tests: all placeBet clamping, deductBetOnDeal guard, deductSplitBet at activeHandIndex+1, deductDoubleBet per-hand, creditOutcomes for all 6 HandOutcome values + split per-hand math, resetBankroll, updateSettings + persistence

## Decisions Made

**Window guard placement:** The subscribe callback was originally wrapped in `if (typeof window !== 'undefined')`, but this caused the `updateSettings persists to localStorage` test to fail because the module was loaded before `vi.stubGlobal('window', {})` ran in `beforeEach`. Moving the check inside the callback body (`if (typeof window === 'undefined') return`) allows the subscription to always be registered while still guarding the localStorage write. All 31 tests pass after this fix.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Subscribe window guard placement caused test failure**
- **Found during:** Task 3 (test execution)
- **Issue:** `if (typeof window !== 'undefined') { useBankrollStore.subscribe(...) }` at module level means the subscription is never registered in test files that import the module at the top (before beforeEach stubs window). The `updateSettings persists to localStorage` test failed because the subscribe callback was never called.
- **Fix:** Moved the window guard inside the subscribe callback: `useBankrollStore.subscribe(state => { if (typeof window === 'undefined') return; ... })`. Subscription now registers unconditionally but only writes when window exists.
- **Files modified:** `src/store/bankrollStore.ts`
- **Verification:** All 31 new tests pass; 161 total pass
- **Committed in:** `cbe54bb` (Task 3 commit, combined with test files)

---

**Total deviations:** 1 auto-fixed (Rule 1 - bug in subscribe registration pattern)
**Impact on plan:** Necessary correctness fix. No scope creep. The fix actually makes the code more robust (always registers subscription, writes only when localStorage available).

## Issues Encountered

None beyond the subscribe guard deviation documented above.

## User Setup Required

None — no external service configuration required. Pure in-memory store with localStorage persistence.

## Next Phase Readiness

- `useBankrollStore` and `useBankrollActions` export complete, stable interfaces for 04-02 (engine integration)
- Splice points documented in RESEARCH.md are ready to consume: `deductBetOnDeal` at `dealNext`, `creditOutcomes` at `scheduleNextDraw` resolve + natural branch, `deductSplitBet`/`deductDoubleBet` in `submitAction`
- `useBankrollStore.getState()` / `setState()` pattern matches existing `useGameStore` / `useDrillStore` access patterns — 04-02 can follow the same idiom
- No blockers

---
*Phase: 04-bankroll*
*Completed: 2026-04-29*
