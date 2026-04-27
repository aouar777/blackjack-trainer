---
phase: 01-engine-and-strategy
plan: 02
subsystem: engine
tags: [blackjack, strategy-table, game-state, fsm, vitest, typescript]

# Dependency graph
requires:
  - Card/Suit/Rank types and cardValue (src/engine/card.ts)
  - calculateTotal, classifyHand, isNatural (src/engine/hand.ts)
  - createShoe, dealCard (src/engine/deck.ts)
provides:
  - Complete 6-deck S17 DAS strategy table (src/data/basicStrategy.ts)
  - getCorrectAction() strategy lookup function (src/engine/strategy.ts)
  - GameState FSM with full hand lifecycle (src/engine/gameState.ts)
  - 54 new tests (17 strategy + 37 game state) bringing total to 88
affects: [03-drill-mode, 04-full-game-mode, all-ui-phases]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Strategy table as typed Record<number, Record<number, Action>> — O(1) lookup, auditable per cell
    - getCorrectAction returns D even when double unavailable — caller substitutes H (separation of concerns)
    - GameState as immutable objects — all transitions return new state, never mutate input
    - hands[] + activeHandIndex from day one — split is additive, no model refactor needed
    - S17 dealer rule: stand on soft 17 — while loop checks both total < 17 AND isSoft for hit condition

key-files:
  created:
    - src/data/basicStrategy.ts
    - src/engine/strategy.ts
    - src/engine/__tests__/strategy.test.ts
    - src/engine/gameState.ts
    - src/engine/__tests__/gameState.test.ts
  modified: []

key-decisions:
  - "getCorrectAction returns D regardless of double availability — caller (game state) substitutes H when double unavailable; keeps strategy table pure"
  - "Dealer peek semantics: only check dealer natural if upcard is A or 10-value — standard Vegas peek rule"
  - "Shoe reshuffle when < 52 cards remain at deal start — per research recommendation (one deck worth)"
  - "Split aces auto-advance through advanceHand loop — no special-case code path needed beyond splitAce flag"
  - "dealerPlay S17 condition: while total < 17; break explicitly at soft 17 — standing on soft 17 is the stop condition"

# Metrics
duration: 4min
completed: 2026-04-27
---

# Phase 01, Plan 02: Strategy Table and Game State FSM Summary

**6-deck S17 DAS strategy table (270 cells) with typed lookup function, and complete game state FSM handling the full hand lifecycle from deal through resolution — 88 total tests, 0 failures**

## Performance

- **Duration:** 4 min
- **Started:** 2026-04-27T15:46:17Z
- **Completed:** 2026-04-27T15:50:41Z
- **Tasks:** 3
- **Files modified:** 5 created, 0 modified

## Accomplishments

- basicStrategy.ts exports complete 6-deck S17 DAS table across three sub-tables: hardTotals (17 rows), softTotals (8 rows), pairs (10 rows)
- strategy.ts exports getCorrectAction() routing via classifyHand(): pair → pairs table, soft → softTotals, hard → hardTotals with 5-21 clamp
- Hard 11 vs Ace correctly returns H (S17-specific rule; differs from H17 where it would return D)
- Pair of 5s correctly returns D (treated as hard 10, never split)
- gameState.ts exports full FSM: createInitialState, dealHand, afterDeal, getAvailableActions, playerHit, playerStand, playerDouble, playerSplit, dealerPlay, resolveOutcomes
- Naturals resolve before player_turn — player natural checked first, dealer peek only on A/10-value upcard
- Split modeling via hands[] + activeHandIndex; split aces auto-advance to dealer_turn with no player actions
- Dealer stands on soft 17 (S17 rules); shoe refreshes when fewer than 52 cards remain
- 88 tests pass across 5 test files (34 from Plan 01 + 17 strategy + 37 game state)

## Task Commits

Each task was committed atomically:

1. **Task 1: Strategy table and lookup function with tests** - `0e31ef7` (feat)
2. **Tasks 2 & 3: Game state FSM with split modeling and comprehensive tests** - `d5bc8a4` (feat)

## Files Created/Modified

- `src/data/basicStrategy.ts` - Action type, hardTotals/softTotals/pairs exports (complete 6-deck S17 DAS table)
- `src/engine/strategy.ts` - getCorrectAction(), dealerKey(), pairKey() internal helpers
- `src/engine/__tests__/strategy.test.ts` - 17 tests: hard/soft/pair sub-tables and S17-specific cells
- `src/engine/gameState.ts` - Hand/GamePhase/HandOutcome/GameState types; all FSM transition functions
- `src/engine/__tests__/gameState.test.ts` - 37 tests: natural detection, action gating, player actions, split edge cases, dealer S17, resolution

## Decisions Made

- **getCorrectAction returns D even when double unavailable:** Keeps strategy table pure; caller (UI/game state) knows context and substitutes H. Per research Open Question 1 recommendation.
- **Dealer peek only on A/10-value upcard:** Only check dealer hole card for natural when upcard is A or 10-value (standard Vegas rule). Non-A/non-10 upcard cannot produce a natural.
- **Shoe reshuffle at < 52 cards:** Simple and safe; avoids mid-hand shoe exhaustion. Per research Open Question 3 recommendation.
- **Split aces auto-advance via existing advanceHand helper:** No special-case logic — splitAce flag in getAvailableActions returns [], and advanceHand handles progression. Clean separation.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed shoe card ordering in test for forced-bust scenario**
- **Found during:** Task 3 (gameState test run)
- **Issue:** Test used `[c('9'), ...createShoe().slice(1)]` expecting 9 to be dealt next, but dealCard takes from the end of the array (index shoe.length-1). The 9 was at index 0 (never dealt first).
- **Fix:** Changed to `[...createShoe().slice(1), c('9')]` so the 9 is at the end (dealt first).
- **Files modified:** src/engine/__tests__/gameState.test.ts
- **Commit:** d5bc8a4 (same task commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - test card ordering bug)
**Impact on plan:** Test-only fix; no implementation changes required.

## Issues Encountered

None beyond the test card-ordering fix above.

## User Setup Required

None.

## Next Phase Readiness

- Pure TypeScript engine is complete: card, deck, hand, strategy, and game state are all tested and correct
- 88 tests pass with 0 failures
- getCorrectAction and GameState FSM are ready for drill mode (Plan 03) and full game mode (Plan 04)
- hands[] + activeHandIndex model is in place — UI components can render any split depth without refactor
- Strategy table sourced from 6-deck S17 DAS chart — no ruleset mismatch risk

---
*Phase: 01-engine-and-strategy*
*Completed: 2026-04-27*
