---
phase: 04-bankroll
plan: 02
subsystem: state-management
tags: [zustand, bankroll, testing, vitest, game-loop, useGameActions]

# Dependency graph
requires:
  - phase: 04-bankroll/04-01
    provides: useBankrollStore + useBankrollActions sealed surface (deductBetOnDeal, creditOutcomes, deductSplitBet, deductDoubleBet)
provides:
  - useGameActions.ts wired with bankroll deduct/credit at all four splice points
  - ModeToggle.tsx forfeiting in-flight bets on mode switch
  - 15 integration tests covering BANK-02 deal/resolve/natural/double/split/substitution flows
affects:
  - 04-03 (UI — BetPicker/BankrollChip can now render against a fully-wired bankroll loop)
  - 04-04 (SettingsPanel/BustScreen rely on bankroll math being correct)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Module-scope mirror helpers: creditOutcomesModule + deductBetOnDealModule — required because scheduleNextDraw is module-scope and cannot call hooks; intentional duplication documented with comment"
    - "creditOutcomes called BEFORE useGameStore.setState in scheduleNextDraw — subscriber consistency (both stores update before any re-render triggered by phase flip)"
    - "Inline bankroll update blocks in submitAction double/split cases — avoids hook-call cycle, symmetric with engine call"
    - "bankroll affordability as third reason for Bug C substitution (D→H, P→H) alongside engine unavailability"
    - "matchMedia stub in beforeEach for all bankroll tests — all submitAction calls in node env need it since dealerloop uses prefersReducedMotion"

key-files:
  created:
    - src/hooks/__tests__/useGameActions.bankroll.test.ts
  modified:
    - src/hooks/useGameActions.ts
    - src/components/ModeToggle/ModeToggle.tsx

key-decisions:
  - "Module-scope helpers (not hook): scheduleNextDraw cannot use hooks; duplicated credit/deduct logic with comment documenting the intentional duplication"
  - "credit BEFORE phase flip in scheduleNextDraw: ensures any subscriber reading both stores post-flip sees consistent state"
  - "Inline bankroll blocks in submitAction switch cases for double/split: cleaner than calling useBankrollActions() which would create hook-call nesting; functionally equivalent"
  - "matchMedia must be stubbed in all bankroll tests that reach submitAction: prefersReducedMotion always runs in submitAction dealer transition path"

patterns-established:
  - "Pattern: module-scope bankroll helpers as mirrors of hook functions when non-React code paths need bankroll mutation"
  - "Pattern: stub matchMedia in beforeEach for any test file using submitAction in node env"

requirements-completed: [BANK-02]

# Metrics
duration: 5min
completed: 2026-04-29
---

# Phase 4 Plan 02: Bankroll Engine Wiring Summary

**Four splice points in useGameActions wiring bankroll deduct/credit into the game FSM (deal, natural, resolve, double, split), plus mode-switch forfeit and 15 integration tests covering all BANK-02 flows**

## Performance

- **Duration:** ~5 min
- **Started:** 2026-04-29T15:03:51Z
- **Completed:** 2026-04-29T15:08:51Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments

- Spliced `deductBetOnDealModule()` at both deal paths (natural + regular) and `creditOutcomesModule()` at both credit paths (natural branch + scheduleNextDraw resolve branch) in `useGameActions.ts`
- Extended Bug C substitution to cover bankroll affordability: `D→H` when `bankroll < activeBet`, `P→H` when `bankroll < currentBet`
- Added inline `double/split` bankroll tracking blocks in `submitAction` switch cases (handBets index-aligned to engine playerHands)
- Updated `ModeToggle.tsx` to clear `currentBet + handBets` on every mode switch (casino-realistic forfeit; bankroll itself preserved)
- 15 new integration tests: all 176 total tests passing (161 prior + 15 new)

## Task Commits

Each task was committed atomically:

1. **Task 1: Splice bankroll calls into useGameActions** - `7acb2a9` (feat)
2. **Task 2: Update ModeToggle to forfeit in-flight bets on mode switch** - `81b3ad6` (feat)
3. **Task 3: Write integration tests for bankroll-aware game flow** - `d2e92be` (test)

## Files Created/Modified

- `src/hooks/useGameActions.ts` — Module-scope helper functions + 5 splice locations wired; bankroll affordability in effectiveCorrect
- `src/components/ModeToggle/ModeToggle.tsx` — Import `useBankrollStore`, clear in-flight state on every mode switch
- `src/hooks/__tests__/useGameActions.bankroll.test.ts` — 15 integration tests covering all BANK-02 behavioral paths

## Decisions Made

**Module-scope mirror helpers:** `scheduleNextDraw` is a module-scope function called from a `setTimeout` callback — it cannot call React hooks. Rather than refactoring `useBankrollActions` to export non-hook functions (which would break the "actions stay in hooks" project convention), two small module-scope mirrors (`deductBetOnDealModule`, `creditOutcomesModule`) were defined at the top of `useGameActions.ts` with a comment explaining the intentional duplication. The hook version in `useBankrollActions.ts` remains the public API.

**Credit before phase flip:** `creditOutcomesModule(withOutcomes.outcomes)` is called BEFORE `useGameStore.setState({ gamePhase: 'outcome', ... })` in `scheduleNextDraw`. This ensures any React subscriber reading both stores after the phase flip sees consistent state — bankroll already reflects the outcome when the UI re-renders.

**Inline double/split blocks:** Rather than calling `useBankrollActions()` inside `submitAction` (a hook calling another hook), the bankroll math is inlined via `useBankrollStore.getState()/setState()` directly in the switch cases. This avoids hook nesting and is functionally identical to calling the hook methods.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] matchMedia not stubbed for tests that trigger dealer transition from submitAction**
- **Found during:** Task 3 (test execution)
- **Issue:** Tests for double/split and strategy substitution call `submitAction`, which reaches `prefersReducedMotion()` → `window.matchMedia(...)` even before the dealer loop fires. `vi.stubGlobal('window', {})` sets window to an empty object with no `matchMedia`. Three tests failed with `TypeError: window.matchMedia is not a function`.
- **Fix:** Added `stubMatchMedia(false)` call in `beforeEach` (before `vi.stubGlobal('window', {})`) so all tests in the suite have a working matchMedia stub. Tests that explicitly need fake timers call `stubMatchMedia(false)` again inside the test body (idempotent).
- **Files modified:** `src/hooks/__tests__/useGameActions.bankroll.test.ts`
- **Verification:** All 15 tests pass; 176 total pass
- **Committed in:** `d2e92be` (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - bug in test setup)
**Impact on plan:** Test-only fix. Production code unchanged. No scope creep.

## Issues Encountered

None beyond the matchMedia stub deviation documented above.

## User Setup Required

None — no external service configuration required. Pure in-memory and localStorage pattern.

## Next Phase Readiness

- BANK-02 engine integration complete: bets deduct on deal, credit on resolve/natural, doubles double, splits track per-hand
- `useBankrollStore` and `useGameActions` are now fully integrated — 04-03 can render `BetPicker`/`BankrollChip` against working math
- `ModeToggle` handles mid-hand mode switch cleanly — no stale `handBets` will confuse the next hand
- Sealed surface (`bankrollStore.ts`, `useBankrollActions.ts`) untouched — all changes stayed in consumers

### Test-setup notes for future plans (04-03/04-04)

Any test that calls `submitAction` in a node environment must stub `matchMedia`. The `stubMatchMedia(matches)` helper pattern from `useGameActions.test.ts` is the established approach. For `useBankrollStore` reset, the pattern is `useBankrollStore.setState({ bankroll, currentBet: null, handBets: [], settings: {...DEFAULT_SETTINGS} })` in `beforeEach`.

---
*Phase: 04-bankroll*
*Completed: 2026-04-29*
