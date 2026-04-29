---
phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation
plan: 01
subsystem: ui
tags: [react, zustand, typescript, game-loop, animation, dealer, timer]

# Dependency graph
requires:
  - phase: 03-full-game-mode
    provides: useGameActions hook with synchronous runDealerPlay and dealer store
provides:
  - dealerDrawOne and dealerShouldHit engine exports for per-card dealer iteration
  - Module-scoped cancellable dealer timer with cancelDealerTimer() export
  - gamePhase='dealer_play' activation at runtime during dealer draw sequence
  - Belt-and-suspenders race protection for mode-switch stale timer scenario
affects:
  - 05-02 Card component (consumes dealer_play phase for hole-card flip timing)
  - 05-03 DealerArea refactor (consumes per-card updates to stagger animations)
  - 05-04 integration (cancelDealerTimer is already wired into ModeToggle)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Module-scoped timer ID for cross-component timer sharing (not useRef)
    - setTimeout chain for variable-count async loops (vs setInterval)
    - Belt-and-suspenders race protection (cancelDealerTimer + phase guard)
    - prefersReducedMotion() read at call-time (not React hook) for JS pacing

key-files:
  created: []
  modified:
    - src/engine/gameState.ts
    - src/engine/__tests__/gameState.test.ts
    - src/hooks/useGameActions.ts
    - src/hooks/__tests__/useGameActions.test.ts
    - src/components/ModeToggle/ModeToggle.tsx

key-decisions:
  - "Module-scoped let dealerTimerId (not useRef) — useGameActions called from multiple components, fresh closures would not share a useRef"
  - "Belt-and-suspenders race protection: ModeToggle calls cancelDealerTimer() AND timer callbacks self-check gamePhase === 'dealer_play'"
  - "DEALER_HIT_DELAY_MS=400 kept for initial reveal pause; DEALER_DRAW_DELAY_MS=600 for between-draws pacing"
  - "prefersReducedMotion() read at call time via window.matchMedia — no React hook needed for JS pacing path"
  - "dealerPlay kept as-is for back-compat; dealerDrawOne and dealerShouldHit are additive-only exports"

patterns-established:
  - "Pattern: Module-scoped cancellable timer for hooks called from multiple consumers"
  - "Pattern: Race guard — check store phase inside setTimeout callback before applying state updates"
  - "Pattern: dealNext calls cancelDealerTimer() as defensive cleanup before new hand"

requirements-completed: []

# Metrics
duration: 7min
completed: 2026-04-29
---

# Phase 5 Plan 01: Dealer Engine Refactor + Per-Card Timer Loop Summary

**Per-card dealer draw loop using cancellable module-scoped setTimeout chain; dealerShouldHit/dealerDrawOne exports; dealer_play phase now activates at runtime**

## Performance

- **Duration:** ~7 min
- **Started:** 2026-04-29T14:12:00Z
- **Completed:** 2026-04-29T14:19:08Z
- **Tasks:** 3
- **Files modified:** 5

## Accomplishments
- Added `dealerShouldHit` (S17 rule) and `dealerDrawOne` (single-card immutable draw) as new exports in `src/engine/gameState.ts` — `dealerPlay` unchanged for back-compat
- Refactored `useGameActions` to schedule dealer draws one at a time via a chained `setTimeout`; `gamePhase: 'dealer_play'` now activates during the dealer sequence
- Wired `cancelDealerTimer()` into `ModeToggle.handleSetMode` to prevent stale timers from corrupting state on mode switch
- Fixed pre-existing flaky `playerHit` test (random shoe could deal a 10-value card giving total 21, auto-advancing incorrectly)
- Full test suite: 114 tests green (102 prior + 7 new engine tests + 5 new dealer-loop tests); build clean

## Task Commits

Each task was committed atomically:

1. **Task 1: Add dealerDrawOne and dealerShouldHit engine exports** - `3ff8a43` (feat)
2. **Task 2: Refactor useGameActions to per-card dealer loop** - `c8729a4` (feat)
3. **Task 3: Wire cancelDealerTimer into ModeToggle + full suite** - `4b1e909` (feat)

## Files Created/Modified
- `src/engine/gameState.ts` - Added `dealerShouldHit` and `dealerDrawOne` exports after existing `dealerPlay`
- `src/engine/__tests__/gameState.test.ts` - Added 7 new tests; fixed flaky playerHit test with deterministic shoe
- `src/hooks/useGameActions.ts` - Full refactor: module-scoped timer, `cancelDealerTimer`, `startDealerLoop`, `scheduleNextDraw`, `DEALER_DRAW_DELAY_MS`
- `src/hooks/__tests__/useGameActions.test.ts` - 5 new per-card loop tests; matchMedia stub for node environment
- `src/components/ModeToggle/ModeToggle.tsx` - Added `cancelDealerTimer()` import and call in `handleSetMode`

## Decisions Made
- Module-scoped `let dealerTimerId` (not `useRef`) because `useGameActions` is called from multiple components — each call produces a fresh closure, `useRef` would not be shared across consumers
- Belt-and-suspenders race protection: both ModeToggle cancellation AND per-callback phase guard
- `DEALER_HIT_DELAY_MS = 400` kept as initial reveal pause; new `DEALER_DRAW_DELAY_MS = 600` for between-draw pacing
- `prefersReducedMotion()` reads `window.matchMedia` at call time (not a React hook) — correctly reads fresh OS value each draw

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed flaky playerHit test with non-deterministic shoe**
- **Found during:** Task 3 (full test suite run)
- **Issue:** Test `playerHit > adds a card to the active hand, stays in player_turn` used `createShoe()` with random ordering — any 10-value card dealt would produce 5+6+10=21, triggering auto-advance to `dealer_turn` and failing the assertion `phase === 'player_turn'`
- **Fix:** Forced deterministic shoe by appending `c('4')` as the last card (dealt first); 5+6+4=15 never triggers auto-advance
- **Files modified:** `src/engine/__tests__/gameState.test.ts`
- **Verification:** Full test suite runs 5 consecutive times without any flaky failure
- **Committed in:** `4b1e909` (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - pre-existing flaky test)
**Impact on plan:** Essential fix — flaky test would have blocked CI/CD. No scope creep.

## Issues Encountered
- Test environment is `node` (not `jsdom`), so `window.matchMedia` is undefined. The hook's `prefersReducedMotion()` already has a `typeof window !== 'undefined'` guard so the hook works fine; tests stub `globalThis.matchMedia` for the per-card loop describe block.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Engine foundation complete: `dealerDrawOne` and `dealerShouldHit` ready for `<Card faceDown>` toggle in Plan 02
- `dealer_play` phase activates at runtime — `DealerArea` re-renders per card automatically (subscribes to `gameState`)
- `cancelDealerTimer` is already wired into `ModeToggle` — Plan 02-04 can proceed without race condition risk
- No new npm dependencies added

---
*Phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation*
*Completed: 2026-04-29*
