---
phase: 04-bankroll
plan: 03
subsystem: ui-components
tags: [react, zustand, bankroll, modal, bet-picker, settings, tailwind]

# Dependency graph
requires:
  - phase: 04-bankroll/04-01
    provides: useBankrollStore + useBankrollActions (placeBet, resetBankroll, updateSettings)
  - phase: 04-bankroll/04-02
    provides: useGameActions wired with bankroll deduct/credit; dealNext requires currentBet set first
provides:
  - BetPicker component with validateBet helper + chip quick-picks + custom input + Deal Hand button
  - BustScreen component with direct single-click reset (recovery context)
  - BetArea wrapper routing idle/outcome/natural to BetPicker or BustScreen based on bankroll vs minBet
  - BankrollChip read-only display ($X,XXX format) in header (game mode only)
  - SettingsPanel modal with 4 form fields (per-field autosave on blur) + armed double-confirm reset
  - GameTable without auto-deal useEffect (removed); BetArea mounted below OutcomeBanner
  - OutcomeBanner without Next Hand button (removed); BetArea owns deal trigger
  - ActionButtons with bankroll affordability gating for Double/Split
  - App.tsx header with BankrollChip (game), gear icon (both modes), SettingsPanel mount
affects:
  - 04-04 (smoke verification against this UI surface)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "validateBet exported helper: pure function tested directly without @testing-library/react (SSR getInitialState limitation)"
    - "useArmedConfirm inline hook: first click arms timer, second click within 3s executes; cleanup on unmount"
    - "Per-field autosave on blur: SettingsPanel fields call updateSettings individually; no Save button needed"
    - "SSR getInitialState behavior: renderToStaticMarkup uses getInitialState() not getState() — dynamic setState doesn't affect SSR snapshot"
    - "Gear icon visible in both modes (configuring settings before mode switch is intentional)"

key-files:
  created:
    - src/components/BetArea/BetPicker.tsx
    - src/components/BetArea/BustScreen.tsx
    - src/components/BetArea/BetArea.tsx
    - src/components/BankrollChip/BankrollChip.tsx
    - src/components/Settings/SettingsPanel.tsx
    - src/components/__tests__/BetPicker.test.tsx
  modified:
    - src/components/GameTable/GameTable.tsx
    - src/components/GameTable/OutcomeBanner.tsx
    - src/components/GameTable/ActionButtons.tsx
    - src/App.tsx

key-decisions:
  - "validateBet helper exported from BetPicker for direct unit testing — SSR renderToStaticMarkup uses getInitialState(), making dynamic setState ineffective for component tests"
  - "BustScreen uses direct single-click reset (recovery context); SettingsPanel uses 3-second armed double-confirm (destructive context) — two patterns, two contexts"
  - "Gear icon (Settings) visible in both drill and game modes — user may configure bankroll settings while in drill mode before switching"
  - "SettingsPanel fields autosave on blur via updateSettings — no explicit Save button needed; simpler flow"
  - "BetArea reads gamePhase from gameStore and bankroll/minBet from bankrollStore — single entry point for idle/outcome/natural rendering decision"

requirements-completed: [BANK-01, BANK-02, BANK-03, BANK-04] # BANK-03 RETRACTED 2026-05-08 by Quick Task 2 — bankroll resets to startingBankroll on each load

# Metrics
duration: 10min
completed: 2026-04-29
---

# Phase 4 Plan 03: Bankroll UI Surface Summary

**Five new components (BetPicker, BustScreen, BetArea, BankrollChip, SettingsPanel) wired into the full game-mode flow; auto-deal and Next Hand button removed; bankroll affordability gating added to ActionButtons**

## Performance

- **Duration:** ~10 min
- **Started:** 2026-04-29T15:13:14Z
- **Completed:** 2026-04-29T15:23:18Z
- **Tasks:** 3
- **Files modified:** 10 (6 created, 4 modified)

## Accomplishments

- Created `BankrollChip.tsx`: reads `useBankrollStore.bankroll`, formats with `toLocaleString('en-US')` for comma-separated display
- Created `BetPicker.tsx`: chip quick-pick buttons (disabled when denom > bankroll or > maxBet), custom number input, Deal Hand button that calls `placeBet(amount)` then `dealNext()`; exports `validateBet(amount, bankroll, settings)` helper for direct testing
- Created `BustScreen.tsx`: direct single-click `resetBankroll()` — recovery context (no double-confirm needed here)
- Created `BetArea.tsx`: wrapper rendering when `gamePhase` is `idle | outcome | natural`; shows `BustScreen` when `bankroll < minBet`, else `BetPicker`
- Created `SettingsPanel.tsx`: Tailwind modal (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`), 4 form fields autosaving on blur, `useArmedConfirm` hook for 3-second armed double-confirm reset, ESC + backdrop-click close, autoFocus first input on open
- Removed auto-deal `useEffect` from `GameTable.tsx` (Pitfall 7 fix — auto-deal incompatible with bet-before-deal flow)
- Removed "Next Hand" button from `OutcomeBanner.tsx` (BetArea owns deal trigger post-outcome)
- Added bankroll affordability gating to `ActionButtons.tsx`: `canDouble = available.includes('double') && bankroll >= activeBet`, `canSplit = available.includes('split') && bankroll >= currentBet`; aria-labels on disabled buttons
- Updated `App.tsx` header: `BankrollChip` (game mode only), gear icon button (both modes) toggling `settingsOpen` state, `SettingsPanel` mounted below main layout
- 12 new BetPicker tests: 9 `validateBet` logic tests + 3 structural SSR render tests; all 188 tests pass

## Task Commits

Each task was committed atomically:

1. **Task 1: BetArea trio + BankrollChip + tests** - `d481787` (feat)
2. **Task 2: SettingsPanel modal** - `d9a0a62` (feat)
3. **Task 3: Wire into GameTable, OutcomeBanner, ActionButtons, App** - `9a21905` (feat)

## Files Created/Modified

- `src/components/BankrollChip/BankrollChip.tsx` — presentational chip, `toLocaleString('en-US')` formatting
- `src/components/BetArea/BetPicker.tsx` — chip buttons + custom input + Deal Hand; exports `validateBet`
- `src/components/BetArea/BustScreen.tsx` — direct reset button (recovery, not destructive)
- `src/components/BetArea/BetArea.tsx` — phase + bankroll gate; routes to BetPicker or BustScreen
- `src/components/Settings/SettingsPanel.tsx` — modal with per-field autosave + armed double-confirm reset
- `src/components/__tests__/BetPicker.test.tsx` — 12 tests covering validateBet logic + structural SSR renders
- `src/components/GameTable/GameTable.tsx` — auto-deal useEffect REMOVED; `<BetArea />` mounted
- `src/components/GameTable/OutcomeBanner.tsx` — Next Hand button REMOVED; `useGameActions` import removed
- `src/components/GameTable/ActionButtons.tsx` — bankroll affordability gating added; aria-labels on disabled buttons
- `src/App.tsx` — header updated with BankrollChip + gear icon; SettingsPanel mounted; settingsOpen state added

## Decisions Made

**validateBet exported helper for testability:** `renderToStaticMarkup` (React SSR) calls `getInitialState()` not `getState()` on Zustand stores (hardcoded as the third argument to `useSyncExternalStore` in Zustand v5 react.js). Dynamic `setState` calls before render have no effect in SSR. Per the plan's explicit downgrade path ("test the helper instead"), `validateBet` is exported from BetPicker and tested as a pure function. This covers all 6 required test behaviors without needing `@testing-library/react`.

**SettingsPanel per-field autosave on blur:** Rather than a Save button, each field calls `updateSettings({field: value})` on blur. This keeps the UX lightweight and aligns with the plan's guidance ("choose blur to keep flow simple").

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Zustand SSR getInitialState prevents dynamic setState in renderToStaticMarkup tests**
- **Found during:** Task 1 (test execution)
- **Issue:** `useSyncExternalStore`'s third argument (server snapshot) in Zustand v5 calls `api.getInitialState()`, not `api.getState()`. Dynamic `setState({bankroll: 1500})` before `renderToStaticMarkup(<BankrollChip />)` had no effect — the component always rendered with the initial bankroll (1000).
- **Fix:** Pivoted BankrollChip and chip-disabled tests to the plan's explicit fallback: (a) test `BankrollChip` formatting against the initial state value (1000 → "1,000" confirms comma separator works), (b) test chip disabling logic via the `validateBet` helper rather than DOM inspection.
- **Files modified:** `src/components/__tests__/BetPicker.test.tsx`
- **Commit:** `d481787`

---

**Total deviations:** 1 auto-fixed (Rule 1 - SSR snapshot behavior)
**Impact on plan:** Test-only change. All 6 required test behaviors are covered. Production component code unchanged.

## Issues Encountered

None beyond the SSR snapshot deviation documented above.

## User Setup Required

None — all new components are self-contained React + Tailwind. No new dependencies.

## Next Phase Readiness

- BANK-01..04 are end-user-functional: bet picker, bankroll chip, settings form, bust screen, reset flows all wired
- 04-04 smoke verification can proceed: visit http://localhost:5173, switch to game mode, verify BetPicker appears, place a bet, deal, play a hand, observe bankroll change, open gear icon, edit settings, reset
- All 188 tests pass; build clean (233 kB JS, 30 kB CSS)
- Sealed surfaces untouched: `src/engine/`, `src/store/bankrollStore.ts`, `src/hooks/useBankrollActions.ts`, `src/components/DrillTable/`, `src/components/FeedbackBanner/`

---
*Phase: 04-bankroll*
*Completed: 2026-04-29*
