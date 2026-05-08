---
phase: quick-1-per-hand-stacked-chip-visual-persist-las
plan: 1
subsystem: bankroll + game-mode UI
tags: [chip-visual, persistence, bankroll, ui-polish, lastBet]
requires:
  - bankrollStore (existing)
  - useBankrollActions (existing)
  - PlayerArea + OutcomeBanner (existing)
provides:
  - lastBet field, persisted alongside bankroll + settings
  - clampBetToBankroll pure helper (3-path resolution)
  - ChipStack presentational component (poker-table feel)
  - new clearBets action (split out of creditOutcomes)
affects:
  - creditOutcomes contract: now credit-only; transient bet state preserved
    until next placeBet
tech-stack:
  added: []
  patterns:
    - clearBets-on-placeBet ensures handBets persists through outcome phase
      so OutcomeBanner can render ChipStack from the still-present bets
key-files:
  created:
    - src/components/ChipStack/ChipStack.tsx
    - src/components/__tests__/ChipStack.test.tsx
  modified:
    - src/store/bankrollStore.ts
    - src/hooks/useBankrollActions.ts
    - src/hooks/useGameActions.ts
    - src/store/__tests__/bankrollStore.test.ts
    - src/hooks/__tests__/useBankrollActions.test.ts
    - src/hooks/__tests__/useGameActions.bankroll.test.ts
    - src/components/BetArea/BetPicker.tsx
    - src/components/GameTable/PlayerArea.tsx
    - src/components/GameTable/OutcomeBanner.tsx
decisions:
  - creditOutcomes split: bankroll credit only; clearBets called from placeBet
    (Decision Tree branch 3 from plan)
  - ChipStack visual: 3 overlapping circles in red-500 / blue-500 / amber-400
    palette; ~16px diameter; 4-6px vertical offset for stack-depth illusion
  - lastBet stale below minBet treated as Path 2 (largest fit chip), matching
    plan's "settings bumped" scenario test
metrics:
  duration_min: 9
  tasks: 2
  files_created: 2
  files_modified: 9
  tests_added: 20
  tests_total_before: 188
  tests_total_after: 208
  completed: 2026-05-08
---

# Quick Task 1: Per-Hand Stacked Chip Visual + Persist Last Bet — Summary

Add a stacked-chip visual showing each hand's bet amount next to active
player hands and on outcome rows, and persist `lastBet` so the player's
most recent wager is pre-selected on the next deal (clamped to current
bankroll on restore).

## What was built

### Task 1: bankrollStore + clampBetToBankroll (commit `18bc13f`)

- `BankrollStore.lastBet: number | null` added; persisted alongside
  `bankroll` + `settings` in localStorage (`currentBet` and `handBets`
  remain transient per Plan 04-01 lock).
- `placeBet` now writes `lastBet: safe` on every successful bet, AND
  calls a new `clearBets()` action FIRST to wipe any prior transient
  `currentBet`/`handBets`. This decoupling lets `creditOutcomes` leave
  bet state intact through the outcome phase so OutcomeBanner can
  render a ChipStack from `handBets`.
- `resetBankroll` clears `lastBet` to null (clean-slate semantics).
- `clampBetToBankroll(lastBet, bankroll, settings)` pure helper exported:
  - Path 1: lastBet exists AND fully affordable → return as-is
  - Path 2: lastBet exists but unaffordable (over bankroll/maxBet OR
    under minBet) → largest chip denomination ≥ minBet that fits
  - Path 3 (fallback): no lastBet, or Path 2 found nothing → first
    chip denomination that fits, else minBet
- `creditOutcomes` (hook + module mirror in `useGameActions`): credits
  bankroll only — no longer clears `currentBet`/`handBets`.

### Task 2: ChipStack + integrations (commit `13f56ee`)

- `ChipStack` component: presentational, reads no store, accepts
  `amount: number` + optional `className`. Renders 3 overlapping chip
  circles (red-500 / blue-500 / amber-400, ~16px diameter, 4-6px
  vertical offset) and a dollar total via `toLocaleString('en-US')`.
  Returns null on `amount === 0`. ARIA label: `Bet $${amount}`.
- `BetPicker`: `defaultAmount` derivation replaced. Was:
  `chipDenominations.find((d) => d <= bankroll && d <= maxBet) ?? minBet`.
  Now: `clampBetToBankroll(lastBet, bankroll, settings)`. New `lastBet`
  field selector added alongside the existing two — all above the only
  return statement (no early return in BetPicker).
- `PlayerArea`: `handBets` field selector added above the existing
  `if (!gameState) return null` early return (Plan 04-04 hook-ordering
  lock). Inside the per-hand `<h3>` row, ChipStack rendered to the
  right of the hand title showing `handBets[i] ?? 0`. Visible during
  `player_turn`, `dealing`, `dealer_reveal`, `dealer_play` because
  `creditOutcomes` no longer clears handBets at end of hand.
- `OutcomeBanner`: `handBets` field selector added above the two
  early returns. Inside each outcome row, ChipStack rendered between
  the cards and the outcome label. Per the new `creditOutcomes`
  contract, handBets is still populated when this banner renders.

## Final ChipStack visual design

| Aspect | Value |
| --- | --- |
| Container | `inline-flex items-center gap-2` |
| Chip canvas | `relative w-4 h-6` (overlap region) |
| Chip size | `w-4 h-4 rounded-full` (16px circles) |
| Bottom chip | `bg-red-500 border-red-700` |
| Middle chip | `bg-blue-500 border-blue-700` (offset `bottom-1`) |
| Top chip | `bg-amber-400 border-amber-600` (offset `bottom-2`) |
| Total label | `text-sm font-semibold text-gray-800 $${n.toLocaleString('en-US')}` |
| ARIA | `aria-label="Bet $${amount}"` |
| Zero case | `if (amount === 0) return null` |

## Decision tree branch taken (Task 2 step 5)

**Branch 3** — `creditOutcomes` was splitting bet state across credit AND
clear, but the clear ran BEFORE the gamePhase flip in `scheduleNextDraw`,
meaning OutcomeBanner would always see `handBets = []`. To preserve the
ChipStack visual on outcome rows, the implementation:

1. Removed the `currentBet: null, handBets: []` clear from `creditOutcomes`
   (both the hook version and the `creditOutcomesModule` mirror in
   `useGameActions.ts`).
2. Added a new `clearBets()` action and call it as the first line of
   `placeBet`. The user's next bet placement is exactly when the prior
   hand's transient state should be wiped.
3. Updated all existing tests in `useBankrollActions.test.ts` and
   `useGameActions.bankroll.test.ts` that asserted post-credit
   `currentBet:null, handBets:[]` to instead assert that the bet state
   IS preserved post-credit (the new contract). Added a new test for
   `clearBets()` itself and one for `placeBet`'s prior-state wipe.

## Tests added

| File | Suite | Tests |
| --- | --- | --- |
| `src/store/__tests__/bankrollStore.test.ts` | `lastBet persistence` | 4 |
| `src/store/__tests__/bankrollStore.test.ts` | `clampBetToBankroll` | 8 |
| `src/hooks/__tests__/useBankrollActions.test.ts` | `creditOutcomes` (replaced 1, added 2) | net +2 |
| `src/components/__tests__/ChipStack.test.tsx` | `ChipStack` | 6 |

**Total: +20 tests. 188 → 208 (all passing).**

## Verification

| Command | Result |
| --- | --- |
| `npx vitest run` | 208 passed, 13 files, 0 failures |
| `npx tsc --noEmit` | clean (no output) |
| `npx vite build` | success in 317ms (52 modules, 234.52 kB JS) |

## Deviations from Plan

None — plan executed as written. The Task 2 step 5 decision tree
explicitly enumerated this branch (3) as the path to take when
`creditOutcomes` clears handBets before the outcome phase begins,
which is exactly what `creditOutcomesModule` in `useGameActions.ts`
was doing (line 78 prior to this task). All anti-pattern guards held:
field selectors only, hooks above early returns, zero new npm deps,
drill mode untouched.

## Self-Check: PASSED

- File `src/components/ChipStack/ChipStack.tsx`: FOUND
- File `src/components/__tests__/ChipStack.test.tsx`: FOUND
- File `src/store/bankrollStore.ts` (modified): FOUND with `lastBet` field
- File `src/hooks/useBankrollActions.ts` (modified): FOUND with `clampBetToBankroll` export and `clearBets` action
- File `src/components/BetArea/BetPicker.tsx` (modified): FOUND using `clampBetToBankroll`
- File `src/components/GameTable/PlayerArea.tsx` (modified): FOUND rendering `<ChipStack>`
- File `src/components/GameTable/OutcomeBanner.tsx` (modified): FOUND rendering `<ChipStack>`
- Commit `18bc13f`: FOUND (Task 1)
- Commit `13f56ee`: FOUND (Task 2)
