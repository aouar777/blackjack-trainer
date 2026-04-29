# Phase 3: Full Game Mode - Research

**Researched:** 2026-04-29
**Domain:** Game FSM extension — dealer reveal, outcome resolution, split sequencing, game store, per-hand feedback in play mode
**Confidence:** HIGH

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| MODE-02 | User can play in full game mode — hand is played out with dealer reveal, hit sequence, and win/loss/push outcome | Engine already has `dealerPlay()`, `resolveOutcomes()`, `GamePhase` FSM, `HandOutcome` types, and `dealerHoleCardRevealed` flag; UI layer needs a gameStore (or gamePhase layer), new components for dealer reveal + outcome display, and an orchestration hook mirroring `useDrillActions` |
</phase_requirements>

---

## Summary

Phase 3 is primarily a **UI orchestration** problem. The engine (`src/engine/gameState.ts`) already implements every function Phase 3 needs: `dealHand`, `afterDeal`, `getAvailableActions`, `playerHit`, `playerStand`, `playerDouble`, `playerSplit`, `dealerPlay`, and `resolveOutcomes`. The `GamePhase` type covers `idle → dealing → player_turn → dealer_turn → resolving`. `HandOutcome` covers `player_blackjack | dealer_blackjack | push | player_win | dealer_win | player_bust`. `dealerHoleCardRevealed` is a boolean in `GameState`. There is no new engine code needed for the core game loop.

What is new: (1) a `gameStore` (separate from `drillStore`) with a game-specific phase overlay (`idle | player_turn | dealer_reveal | dealer_play | outcome | next_ready`), (2) a `useGameActions` hook that calls the existing engine functions in sequence, (3) UI components for the full game table (hole-card display, dealer play-out sequence, outcome banner, next-hand button), and (4) wiring strategy feedback into each player action during game mode (reuse `getExplanation`, `getHighlightKey`, and the feedback display pattern from Phase 2).

**One significant bug exists in `dealerPlay`** (line 270 of `gameState.ts`): the `while` condition `total < 17 || (total === 17 && !isSoft)` is inverted — it hits at hard 17 (because `!isSoft` is true for hard 17, making the condition `17 < 17 || (17 === 17 && true)` = `false || true` = `true`). The S17 rule is "stand on soft 17," meaning hit when `total < 17`, and also hit when `total === 17 && isSoft` (H17 rule). For S17, stand on soft 17 means the only hit condition is `total < 17`. The existing test at line 362 asserts 2 cards remain for A+6 (soft 17) and passes — this needs re-examination but likely the while-loop is broken and the test happens to pass by chance. This must be audited carefully in Wave 0.

**Primary recommendation:** Create a separate `gameStore` (do not reuse `drillStore`), write a `useGameActions` hook, build a `GameTable` component that replaces the Phase 3 placeholder in `App.tsx`, and wire in feedback after each player decision using the same `getExplanation`/`getHighlightKey` helpers already in production.

---

## Standard Stack

### Core (no new installs needed)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Zustand | 5.0.12 | gameStore for full game mode state | Already installed; same pattern as drillStore |
| React 19 | 19.2.5 | Component rendering | Already installed |
| Tailwind CSS | 4.2.4 | Styling | Already installed |
| Vitest | 4.1.5 | Engine unit tests | Already installed |

**No new npm installs required for Phase 3.**

### No Animations Library

The project has no animation library and none is needed. Dealer hit sequencing can use `setTimeout`-based state transitions inside `useGameActions`. For testability, the delay value should be a constant (e.g., `DEALER_HIT_DELAY_MS = 400`) with an override mechanism (e.g., set to 0 in tests). Do not add `framer-motion` or similar — this is out of scope for Phase 3.

---

## Architecture Patterns

### Recommended File Layout (Phase 3 additions)

```
src/
├── engine/                        # UNCHANGED — all functions exist
│   └── gameState.ts               # dealerPlay bug fix needed (S17 audit)
├── store/
│   ├── drillStore.ts              # UNCHANGED
│   ├── uiStore.ts                 # UNCHANGED
│   └── gameStore.ts               # NEW: full game mode state
├── hooks/
│   ├── useDrillActions.ts         # UNCHANGED
│   └── useGameActions.ts          # NEW: game mode orchestration
├── components/
│   ├── DrillTable/                # UNCHANGED
│   ├── FeedbackBanner/            # UNCHANGED (reuse in game mode too)
│   ├── ModeToggle/                # UNCHANGED
│   ├── StrategyChart/             # UNCHANGED (reuse in game mode)
│   └── GameTable/                 # NEW
│       └── GameTable.tsx          # Dealer area, player area, outcome banner
└── App.tsx                        # MODIFY: replace placeholder with <GameTable />
```

### Pattern 1: Separate gameStore (not reusing drillStore)

**Why separate:** `drillStore` has a drill-specific `drillPhase` (`dealing | awaiting_action | showing_feedback`) that does not map to the game mode lifecycle. Game mode needs additional states: `dealer_reveal`, `dealer_play`, and `outcome`. Merging them into one store would require nullable fields and complex phase guards. Separate stores are cleaner, testable, and match the established `useDrillStore` pattern.

**gameStore shape:**

```typescript
// src/store/gameStore.ts
import { create } from 'zustand'
import type { GameState } from '../engine/gameState'
import type { Action } from '../engine/strategy'
import type { PlayerAction } from '../engine/gameState'

export type GameModePhase =
  | 'idle'            // nothing dealt yet
  | 'player_turn'     // player can act
  | 'dealer_reveal'   // hole card flipping (transition state — brief)
  | 'dealer_play'     // dealer drawing cards (may be instant or animated)
  | 'outcome'         // win/loss/push shown; waiting for "Next Hand"
  | 'natural'         // player or dealer natural; immediate outcome

interface GameFeedback {
  handIndex: number       // which split hand this is for
  isCorrect: boolean
  correctAction: Action
  playerAction: PlayerAction
  explanation: string
}

interface GameStore {
  gamePhase: GameModePhase
  gameState: GameState | null
  feedbackHistory: GameFeedback[]  // one entry per player decision this hand
  lastFeedback: GameFeedback | null // most recent decision feedback (for banner)
}

export const useGameStore = create<GameStore>()(() => ({
  gamePhase: 'idle',
  gameState: null,
  feedbackHistory: [],
  lastFeedback: null,
}))
```

**Key rules:**
- No actions inside the store — `useGameActions` hook updates via `useGameStore.setState()` (same pattern as `useDrillActions` / `useDrillStore`)
- `feedbackHistory` accumulates all decisions in a hand (useful for splits)
- `lastFeedback` is reset on each new decision so FeedbackBanner shows the most recent

### Pattern 2: useGameActions Hook — Engine Call Sequence

The hook orchestrates the complete hand lifecycle by calling existing engine functions:

```typescript
// src/hooks/useGameActions.ts
import {
  createInitialState, dealHand, afterDeal, getAvailableActions,
  playerHit, playerStand, playerDouble, playerSplit,
  dealerPlay, resolveOutcomes
} from '../engine/gameState'
import type { PlayerAction } from '../engine/gameState'
import { getCorrectAction } from '../engine/strategy'
import { getExplanation } from '../data/explanations'
import { useGameStore } from '../store/gameStore'

export const DEALER_HIT_DELAY_MS = 400  // set to 0 in tests

export function useGameActions() {
  function dealNext() {
    const current = useGameStore.getState()
    let state = current.gameState ?? createInitialState()
    let dealt = afterDeal(dealHand(state))

    // Handle naturals: go directly to 'natural' phase (show outcome immediately)
    if (dealt.phase === 'resolving') {
      useGameStore.setState({
        gamePhase: 'natural',
        gameState: dealt,
        feedbackHistory: [],
        lastFeedback: null,
      })
      return
    }

    useGameStore.setState({
      gamePhase: 'player_turn',
      gameState: dealt,
      feedbackHistory: [],
      lastFeedback: null,
    })
  }

  function submitAction(playerAction: PlayerAction) {
    const { gamePhase, gameState, feedbackHistory } = useGameStore.getState()
    if (gamePhase !== 'player_turn' || !gameState) return

    const activeHand = gameState.playerHands[gameState.activeHandIndex]
    const dealerUpcard = gameState.dealerHand.cards[0]
    const correctAction = getCorrectAction(activeHand.cards, dealerUpcard)
    const playerStrategyAction = playerActionToStrategyAction(playerAction)
    const isCorrect = playerStrategyAction === correctAction
    const explanation = getExplanation(activeHand.cards, dealerUpcard)

    const feedback = {
      handIndex: gameState.activeHandIndex,
      isCorrect,
      correctAction,
      playerAction,
      explanation,
    }

    // Apply the player action to the engine state
    let newEngineState = gameState
    switch (playerAction) {
      case 'hit':    newEngineState = playerHit(gameState); break
      case 'stand':  newEngineState = playerStand(gameState); break
      case 'double': newEngineState = playerDouble(gameState); break
      case 'split':  newEngineState = playerSplit(gameState); break
    }

    const updatedHistory = [...feedbackHistory, feedback]

    // Did the player action transition to dealer_turn?
    if (newEngineState.phase === 'dealer_turn') {
      useGameStore.setState({
        gamePhase: 'dealer_reveal',
        gameState: newEngineState,
        feedbackHistory: updatedHistory,
        lastFeedback: feedback,
      })
      // Kick off dealer play after brief reveal delay
      setTimeout(() => runDealerPlay(newEngineState, updatedHistory, feedback), DEALER_HIT_DELAY_MS)
    } else {
      // Still in player_turn (hit on multi-hand or advancing to next split hand)
      useGameStore.setState({
        gamePhase: 'player_turn',
        gameState: newEngineState,
        feedbackHistory: updatedHistory,
        lastFeedback: feedback,
      })
    }
  }

  function runDealerPlay(state: GameState, history: GameFeedback[], lastFb: GameFeedback) {
    const afterDealer = dealerPlay(state)
    const withOutcomes = resolveOutcomes(afterDealer)
    useGameStore.setState({
      gamePhase: 'outcome',
      gameState: withOutcomes,
      feedbackHistory: history,
      lastFeedback: lastFb,
    })
  }

  return { dealNext, submitAction }
}
```

**Critical design notes:**
- `setTimeout` is used ONLY for the dealer reveal pause. This is UI pacing, not business logic. The engine calls (`dealerPlay`, `resolveOutcomes`) are synchronous and pure — no async in the engine.
- For tests: override `DEALER_HIT_DELAY_MS = 0` or use `vi.useFakeTimers()` to advance time.
- `split` action: after `playerSplit()`, the engine may return `player_turn` (with `activeHandIndex` still 0, pointing to the first new hand) or `dealer_turn` (if split aces). The hook correctly handles both by checking `newEngineState.phase`.

### Pattern 3: GameTable Component — Full UI Layout

New component replaces the `"Full Game Mode — Coming in Phase 3"` placeholder in `App.tsx`.

**Sections to render:**
1. **DealerArea**: Dealer upcard always shown; hole card shown as face-down until `gamePhase === 'dealer_reveal'` or later (check `gameState.dealerHoleCardRevealed`). After reveal, show all dealer cards + total.
2. **PlayerArea**: Show all split hands. Highlight the active hand (`activeHandIndex`). For each hand, show cards + total. For split aces, show "(Ace)" note.
3. **ActionButtons**: Show Hit/Stand/Double/Split based on `getAvailableActions(gameState)`. Disabled unless `gamePhase === 'player_turn'`.
4. **FeedbackBanner (reused)**: Show after each player action. But adapt to game mode — display the banner during both `player_turn` (after action) AND `outcome` phase.
5. **OutcomeBanner**: New component shown in `outcome` and `natural` phases. Displays per-hand outcomes (Win / Lose / Push / Blackjack / Bust) from `gameState.outcomes`. Shows a "Next Hand" button.
6. **StrategyChart (reused)**: Show below the table, highlight from most recent `lastFeedback`.

**Hole card rendering logic (render layer only, no Card type change needed):**
```typescript
// In DealerArea:
const holeRevealed = gameState?.dealerHoleCardRevealed ?? false

// Card 0 = upcard (always visible)
// Card 1 = hole card (face-down until holeRevealed)
{holeRevealed
  ? <CardFace card={dealerHand.cards[1]} />
  : <CardBack />   // just a styled div "?"
}
```
No changes to the `Card` type are needed. `dealerHoleCardRevealed: boolean` already exists on `GameState` (line 31 of `gameState.ts`). Render `"?"` for the hole card when not revealed.

### Pattern 4: Strategy Feedback in Game Mode

**Answer: Yes, fire strategy feedback on every player decision in game mode** — same as drill mode. This is the core training value and FEED-01/02/03 are already marked Complete. Reuse `getExplanation()` and `getHighlightKey()` directly.

The `feedbackHistory` array in `gameStore` stores every feedback for the hand. For splits, each sub-hand decision produces a feedback entry. The `lastFeedback` field drives what `FeedbackBanner` shows immediately after each action.

**FeedbackBanner reuse strategy:**
- `FeedbackBanner` currently reads from `useDrillStore` — it needs to be made generic or duplicated.
- Cleanest approach: extract `FeedbackBanner` to accept props instead of reading from store directly, then pass from both `DrillTable` (drill mode) and `GameTable` (game mode). This is a small refactor but avoids a game-mode-specific `GameFeedbackBanner`.
- Alternative: keep the banner as-is and create a thin `GameFeedbackBanner` wrapper that reads from `useGameStore`. Simple and avoids touching Phase 2 code.

### Pattern 5: Natural Blackjack Short-Circuit

**On deal, if `afterDeal` returns `phase === 'resolving'`:**
- Engine already handles natural detection in `afterDeal()` (lines 86-116 of `gameState.ts`)
- Player natural: `outcomes[0] = 'player_blackjack'` or `'push'`; `dealerHoleCardRevealed = true`
- Dealer natural (peek only on A/10-value upcard): `outcomes[0] = 'dealer_blackjack'`; `dealerHoleCardRevealed = true`
- In game mode: set `gamePhase = 'natural'` and show the outcome immediately. No action buttons. Show OutcomeBanner with "Blackjack!" or "Dealer Blackjack" or "Push — Both Blackjack".
- Do NOT skip naturals in game mode (unlike drill mode). Game mode must show them.

**Natural + payout note:** The REQUIREMENTS say `MODE-02` — no mention of 3:2 payout tracking. There is no `STAT-*` requirement for payout in Phase 3 (stats are Phase 4). Simply display the outcome label. Phase 3 does not need to compute 3:2 payout amounts.

### Pattern 6: Split Hand Play-Out Sequencing

**How activeHandIndex advances — already implemented in engine:**

From `gameState.ts` `advanceHand()` (lines 322-331):
```typescript
function advanceHand(state: GameState): GameState {
  const nextIndex = state.activeHandIndex + 1
  if (nextIndex >= state.playerHands.length) {
    return { ...state, activeHandIndex: nextIndex, phase: 'dealer_turn' }
  }
  return { ...state, activeHandIndex: nextIndex }
}
```

- `playerStand` → calls `advanceHand` → bumps index or goes to `dealer_turn`
- `playerHit` bust → calls `advanceHand`
- `playerDouble` → calls `advanceHand` after one card
- `playerSplit` non-ace → stays at `activeHandIndex` (index 0, now pointing to hand1 of the split)
- `playerSplit` aces → calls `advanceHand` twice (once per ace hand), auto-reaches `dealer_turn`

**Dealer plays ONLY after ALL sub-hands resolve.** This is enforced by the engine: `dealer_turn` phase starts only when `advanceHand` runs out of player hands (line 326: `nextIndex >= state.playerHands.length`).

**All-bust edge case:** If ALL player hands bust, the dealer still plays (or rather, `dealerPlay` is called but outcomes resolve to `player_bust` for each). Technically you can skip dealer play when all hands busted — but the engine doesn't do this, and it's cleaner to always call `dealerPlay` for consistency. The `resolveOutcomes` function correctly handles busted hands (`if (playerTotal > 21) return 'player_bust'` — line 302).

**Split aces one-card enforcement:** The `splitAce: true` flag on hands created from `playerSplit` causes `getAvailableActions` to return `[]` (line 133 of `gameState.ts`). The `playerSplit` function for aces calls `advanceHand` twice (lines 248-254), auto-advancing past both ace hands to `dealer_turn`. The UI hook never needs to check for split aces explicitly — if `gameState.phase === 'dealer_turn'` immediately after `playerSplit`, the hook just kicks off the dealer sequence.

### Pattern 7: The dealerPlay S17 Bug — MUST AUDIT

**Current code (lines 268-290 of gameState.ts):**
```typescript
let { total, isSoft } = calculateTotal(dealerCards)
while (total < 17 || (total === 17 && !isSoft)) {
  if (total < 17) {
    // deal card...
  } else {
    break
  }
}
```

**The problem:** The `while` condition is `total < 17 || (total === 17 && !isSoft)`. For hard 17 (`isSoft = false`): `17 < 17 || (17 === 17 && true)` = `false || true` = `true` → the while body executes, but the inner `if (total < 17)` is false, so it hits `break`. **Net result: hard 17 stands** (by luck of the inner break). For soft 17 (`isSoft = true`): `17 < 17 || (17 === 17 && false)` = `false || false` = `false` → while exits immediately → soft 17 also stands (S17 rule correct).

**So the current logic is accidentally correct** — the outer while condition is wrong but the inner `if/break` compensates. However it is a latent bug waiting to happen if someone refactors. **Recommendation:** Fix the while condition in Phase 3 to the correct S17 form:

```typescript
// Correct S17: hit while total < 17, OR while total === 17 and isSoft (that's H17 only)
// S17 (stand on soft 17): hit ONLY while total < 17
while (total < 17) {
  const { card, remainingShoe } = dealCard(shoe)
  // ...
}
```

This simplification correctly implements S17. The existing test `'dealer stands on soft 17 (A+6)'` (line 362) must continue to pass.

### Anti-Patterns to Avoid

- **Reusing drillStore for game mode:** DrillStore's `drillPhase` has no `dealer_reveal`, `dealer_play`, or `outcome` states. A separate `gameStore` is the right move.
- **Putting dealer hit logic inside a useEffect with real delays in production and fake in tests:** Instead, make the delay a module-level constant and use `vi.useFakeTimers()` in tests. The hook function stays pure from the test's perspective.
- **Skipping naturals in game mode (as drill mode does):** In game mode, naturals MUST be shown — they are part of the game experience. Only drill mode skips them.
- **Adding a face-up/face-down flag to the Card type:** No Card type change needed. `GameState.dealerHoleCardRevealed` already tracks this at the state level. The render layer uses `gameState.dealerHoleCardRevealed` to decide whether to show the hole card.
- **Calling `resolveOutcomes` before `dealerPlay`:** The dealer must play out before outcomes resolve (except for naturals, where `afterDeal` already sets outcomes). Always call `dealerPlay` → `resolveOutcomes` in sequence.
- **Showing OutcomeBanner before dealer finishes playing:** The `outcome` gamePhase is set only inside `runDealerPlay` after both engine calls complete. Do not set `gamePhase: 'outcome'` during `dealer_reveal`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Dealer draw-to-17 loop | Any new dealer draw logic | `dealerPlay()` in `src/engine/gameState.ts` (line 264) | Already implemented and tested (4 tests in `gameState.test.ts`) |
| Win/loss/push comparison | Any new comparison logic | `resolveOutcomes()` in `src/engine/gameState.ts` (line 294) | Already handles bust, multi-hand splits, all outcome types |
| Natural detection | Any new natural check | `afterDeal()` in `src/engine/gameState.ts` (line 85) | Already handles player natural first, dealer peek, push detection |
| Split sequencing | Any new split hand logic | `playerSplit()` + `advanceHand()` in `src/engine/gameState.ts` | Already tested (split aces auto-advance to dealer_turn) |
| Available action gating | Any new action availability check | `getAvailableActions()` in `src/engine/gameState.ts` (line 126) | Already handles splitAce no-hit, max-4-hands no-split, 2-card double |
| Strategy explanation | Any new explanation system | `getExplanation()` in `src/data/explanations.ts` | Already built with template dispatch, covering all hand types |
| Strategy chart highlight | Any new chart logic | `getHighlightKey()` + `StrategyChart` | Already built; accepts `HighlightKey | null` prop |

**Key insight:** The entire game logic is solved. Phase 3 is a UI wiring exercise on top of a fully-tested engine. The only genuine new work is the gameStore, useGameActions hook, and GameTable component.

---

## Common Pitfalls

### Pitfall 1: dealerPlay S17 While-Loop Logic

**What goes wrong:** The current `dealerPlay` while loop is `total < 17 || (total === 17 && !isSoft)` — logically incorrect for S17 but accidentally works due to inner `if/break`. Anyone refactoring this loop can break it.

**Why it happens:** Possibly a typo — the H17 condition is `total < 17 || (total === 17 && isSoft)` (hit soft 17). The S17 condition negates that to just `total < 17`.

**How to avoid:** In Phase 3 Wave 0, fix the while condition to `while (total < 17)` and verify the S17 tests still pass. Add a regression test: `dealer stands on hard 17` and `dealer stands on soft 17`.

**Warning signs:** If dealer draws on hard 17 during play — but this is masked by the inner break currently.

### Pitfall 2: Game Mode Shows Naturals Unlike Drill Mode

**What goes wrong:** Developer copies `useDrillActions.dealNext()` pattern (which skips naturals) into `useGameActions.dealNext()`, causing game mode to also skip naturals.

**Why it happens:** Drill mode intentionally skips naturals (no player decision = no drill value). Game mode must NOT skip them — naturals are important game events.

**How to avoid:** In `useGameActions.dealNext()`, when `afterDeal().phase === 'resolving'`, set `gamePhase = 'natural'` and display the outcome. Do NOT loop.

**Warning signs:** Player never sees a blackjack in game mode.

### Pitfall 3: Feedback Accumulation Across Split Hands

**What goes wrong:** For a 3-hand split scenario, `feedbackHistory` accumulates 3 feedback entries. If the UI shows `lastFeedback` during `outcome` phase after all splits resolve, the user sees only the last decision's feedback, missing the first two.

**Why it happens:** `lastFeedback` tracks the most recent decision, not all decisions.

**How to avoid:** In `OutcomeBanner`, render all entries in `feedbackHistory` as a summary (e.g., "Hand 1: Hit — Correct. Hand 2: Stand — Incorrect (should Double)."). This is a display decision; the data is already in `feedbackHistory`.

**Warning signs:** User splits 3 times, only sees feedback for last decision.

### Pitfall 4: Double-After-Split (DAS) Feedback Correctness

**What goes wrong:** After splitting, if the player is on a split hand with 2 cards, `getCorrectAction()` may return `'D'`. In `useDrillActions`, double was always available on the initial hand. But on a split hand in game mode, double IS available (DAS = double after split = yes, per project rules — `getAvailableActions` includes `double` for any 2-card non-split-ace hand). So `getCorrectAction` returning `'D'` is valid and correct.

**How to avoid:** No substitution needed for split hands in game mode. Double is always available on the first 2 cards of any non-split-ace hand including split results. The existing engine `getAvailableActions` already handles this correctly.

**Warning signs:** Feedback says "Correct move: Double" but the Double button was disabled.

### Pitfall 5: Advancing activeHandIndex After Final Split Hand Bust

**What goes wrong:** If the last split hand busts, `advanceHand` sets `phase = 'dealer_turn'`. The hook must detect this and kick off dealer play. If the hook checks `newEngineState.phase === 'player_turn'` to decide whether to continue player actions, it handles this correctly — but if it only checks for stand/double to trigger dealer, it misses the bust path.

**How to avoid:** In `useGameActions.submitAction()`, after any player action, check `newEngineState.phase`. If `=== 'dealer_turn'`, transition to `dealer_reveal` and kick off dealer play. If `=== 'player_turn'`, stay in `player_turn`. This single check handles all transitions correctly (stand, double, bust, split-ace auto-advance).

**Warning signs:** After final split hand busts, game gets stuck in `player_turn` with no cards to act on.

### Pitfall 6: FeedbackBanner Coupling to drillStore

**What goes wrong:** `FeedbackBanner` currently imports `useDrillStore` directly (line 2 of `FeedbackBanner.tsx`). In game mode, feedback lives in `gameStore`. Rendering `FeedbackBanner` in game mode shows no feedback.

**How to avoid:** Either (a) refactor `FeedbackBanner` to accept feedback and phase as props, or (b) create a thin `GameFeedbackBanner` that reads from `useGameStore`. Option (b) has zero risk of breaking Phase 2. **Recommended: option (b)** — create `GameFeedbackBanner` as a new component (20 lines), leaving `FeedbackBanner` untouched.

**Warning signs:** No feedback shown during game mode even though player makes decisions.

---

## Specific Question Answers

### Q1: Game-state FSM Shape

**FSM:** `gameStore.gamePhase` is the UI-layer state machine. It maps to `GameState.phase` (engine FSM) as follows:

| gamePhase (UI) | GameState.phase (engine) | Description |
|----------------|--------------------------|-------------|
| `idle` | `idle` | Nothing dealt |
| `player_turn` | `player_turn` | Player acting |
| `dealer_reveal` | `dealer_turn` | Brief pause before dealer draws |
| `dealer_play` | `dealer_turn` | Dealer drawing (can use for per-card animation) |
| `outcome` | `resolving` | Outcomes computed, display result |
| `natural` | `resolving` | Natural shortcut — skip player turn |

The engine FSM in `gameState.ts` already handles `idle → dealing → player_turn → dealer_turn → resolving`. The UI layer adds `dealer_reveal` and `natural` as sub-states within `dealer_turn` and `resolving` respectively. **Reuse existing gameState engine; add gameStore for UI-layer phases.**

### Q2: Dealer Auto-Play Loop

**Where:** `runDealerPlay()` inside `useGameActions.ts` as a plain function (not a hook). It calls `dealerPlay(state)` (synchronous pure function from engine) then `resolveOutcomes(afterDealer)` (also synchronous). The `setTimeout` for `dealer_reveal → dealer_play` visual pacing is in `submitAction` before calling `runDealerPlay`. The engine has no async.

**For per-card animation (optional for Phase 3):** If you want each dealer card drawn separately with a delay, split `dealerPlay` into a `dealerDrawOne` helper that deals one card at a time. This is NOT in the current engine. For Phase 3, calling `dealerPlay` all at once (instantaneous after `DEALER_HIT_DELAY_MS` pause) is sufficient.

**Testability:** The `DEALER_HIT_DELAY_MS` constant defaults to `400`. Tests use `vi.useFakeTimers()` and `vi.advanceTimersByTime(500)` to trigger the timeout. Engine functions `dealerPlay` and `resolveOutcomes` are already unit-tested in isolation.

### Q3: Hole Card Representation

**Current state:** `GameState.dealerHoleCardRevealed: boolean` (line 31 of `gameState.ts`). No `faceUp` flag on `Card`. The hole card is always `dealerHand.cards[1]` (second card dealt). 

**No Card type change needed.** Handle at render layer only:
- `dealerHoleCardRevealed === false` → render `cards[1]` as `"[?]"` placeholder
- `dealerHoleCardRevealed === true` → render `cards[1]` as the actual card

After naturals (`afterDeal` with natural), `dealerHoleCardRevealed` is set to `true` automatically (lines 97, 110 of `gameState.ts`). After dealer play, `dealerPlay` sets it to `true` (line 289 of `gameState.ts`).

### Q4: Outcome Resolution

**Already fully implemented in engine:**
- `resolveOutcomes()` in `gameState.ts` lines 294-313
- Per-hand outcomes: `player_bust | player_win | dealer_win | push`
- Natural outcomes set directly by `afterDeal`: `player_blackjack | dealer_blackjack | push`
- `HandOutcome` type covers all 6 cases (line 16-22 of `gameState.ts`)

**No new code needed for outcome detection.** Phase 3 only needs to display these outcomes in the UI.

**3:2 payout:** Not required by MODE-02, not tracked by any STAT-* requirement. Display outcome labels only.

**Per-hand for splits:** `outcomes: (HandOutcome | null)[]` array in `GameState` has one entry per player hand. `resolveOutcomes` fills all entries in one pass. `OutcomeBanner` renders one row per hand in `gameState.playerHands`.

### Q5: Split Play-Out Sequencing

See Pattern 6 above and Pitfall 5. Summary:
- `activeHandIndex` advances via `advanceHand()` on every terminal action (stand, bust, double, split-ace auto-advance)
- UI hook detects `engine.phase === 'dealer_turn'` to trigger dealer sequence
- Split aces auto-advance to `dealer_turn` within `playerSplit()` (no hook intervention needed)
- All-bust case: dealer still plays (correct behavior — call `dealerPlay` unconditionally)

### Q6: Natural Blackjack Short-Circuit

**In game mode (unlike drill mode):** After `afterDeal` returns `phase === 'resolving'`:
- Set `gamePhase = 'natural'`
- Do NOT offer action buttons
- Show `OutcomeBanner` immediately with the outcome (`player_blackjack`, `dealer_blackjack`, or `push`)
- `dealerHoleCardRevealed` is already `true` (set by `afterDeal`)
- Show "Next Hand" button

**Dealer also has natural:** Handled by `afterDeal()`. If player has natural, check dealer for push first (lines 91-93). If no player natural but dealer upcard is A/10 and dealer has natural, set `dealer_blackjack` (lines 106-113). This is already correct.

### Q7: Component Reuse vs New

**Reuse unchanged:**
- `ModeToggle` — already has Drill / Full Game toggle (no changes needed)
- `StrategyChart` — already accepts `highlight: HighlightKey | null` prop (no changes needed)

**Reuse with adaptation:**
- `FeedbackBanner` — reads from `useDrillStore` directly. Create `GameFeedbackBanner` (thin wrapper reading from `useGameStore`) rather than modifying Phase 2's component.

**New components needed:**
- `GameTable` — main game mode layout (replaces Phase 3 placeholder in `App.tsx`)
  - Sub-sections: DealerArea, PlayerHands, ActionButtons, OutcomeBanner
  - Can be one file for Phase 3 simplicity, or split into sub-components
- `OutcomeBanner` — shows win/loss/push per hand; "Next Hand" button; distinct from `FeedbackBanner` (which shows strategy correctness)

**App.tsx change:** Replace `<div>Full Game Mode — Coming in Phase 3</div>` (line 54-56) with `<GameTable />`. The conditional is already there: `mode === 'game'`.

### Q8: Strategy Feedback in Game Mode

**Yes, fire strategy feedback on every player decision.** FEED-01, FEED-02, FEED-03, FEED-04 are all marked Complete and apply to both modes. The requirement says "every decision" — game mode is not exempted.

**Implementation:** Same as drill mode — call `getCorrectAction()` + `getExplanation()` + `getHighlightKey()` on every `submitAction()` call. Store feedback in `gameStore.lastFeedback` for banner display. The `StrategyChart` highlight should show during `player_turn` (after each action) AND `outcome` (for the final decision).

**Timing difference from drill mode:** In drill mode, `showing_feedback` freezes the UI until "Next Hand". In game mode, the dealer sequence continues even while feedback is shown. The feedback banner can remain visible through `dealer_reveal`, `dealer_play`, and `outcome` phases — the player sees both the strategy feedback AND the dealer playing out simultaneously (or sequentially). This is a richer UX.

### Q9: Pacing / Animations

**Current visual layer:** No card animation components exist. `DrillTable` renders cards as `<span className="...font-mono text-lg">`. Cards are text-based.

**Phase 3 recommendation:** Keep text-based cards, add a single `DEALER_HIT_DELAY_MS = 400` pause between reveal and dealer standing. No CSS transitions needed for Phase 3. User mentioned "nicer card visuals" as a future want — defer to a later phase.

**Testability:** Use `vi.useFakeTimers()` in Vitest. The `useGameActions` hook's `setTimeout` is testable:
```typescript
// In test:
vi.useFakeTimers()
act(() => { useGameActions().submitAction('stand') })
expect(useGameStore.getState().gamePhase).toBe('dealer_reveal')
vi.advanceTimersByTime(500)
expect(useGameStore.getState().gamePhase).toBe('outcome')
```

### Q10: Testing

**Engine tests already covering Phase 3 scenarios (from `gameState.test.ts`):**
- `dealerPlay` — 4 tests: hard 16 hits, soft 17 stands (S17), hard 18 stands, soft 16 hits
- `resolveOutcomes` — 6 tests: win, loss, push, bust, dealer bust, multi-hand split
- `afterDeal` naturals — 5 tests: player natural, dealer natural, both, neither, non-A/10 upcard
- `playerSplit` aces — 2 tests: auto-advance to dealer_turn, 2 cards each

**New engine tests needed (Wave 0):**
- Fix and test the `dealerPlay` S17 while-loop (regression: hard 17 should NOT draw)
- `resolveOutcomes` with all-bust scenario (all `player_bust` → dealer still plays but all outcomes are bust)
- `playerSplit` then stand first hand, bust second hand → verify `dealer_turn` reached

**New component/hook tests (Wave 0):**
- `useGameActions.dealNext()` with natural hand → `gamePhase === 'natural'`, no action buttons
- `useGameActions.submitAction('stand')` on last hand → `gamePhase === 'dealer_reveal'` then `'outcome'` after timer
- `useGameActions.submitAction('hit')` bust mid-split → `gamePhase === 'player_turn'` pointing to next hand
- `GameTable` render: during `player_turn`, action buttons enabled; during `outcome`, action buttons hidden

### Q11: Pitfalls and Gotchas

1. **dealerPlay S17 bug** — already documented above. Fix `while (total < 17)` in Wave 0.
2. **Dealer draws into soft 17:** The current S17 logic correctly stands on soft 17 (as confirmed by test line 362). After the while-loop fix, re-verify this.
3. **DAS (double after split) feedback:** After splitting 8s, player has 8+K = hard 18 on hand 0. `getCorrectAction([8, K], dealer_upcard)` correctly returns `S`. No special casing needed.
4. **Split aces + strategy feedback:** When `playerSplit` is called for aces, the engine auto-advances to `dealer_turn` without a player action on the ace hands. The `submitAction('split')` feedback fires for the split decision itself (correct play = 'P'). No feedback fires for the ace hands (no player action taken). This is correct — there is nothing to give feedback on for auto-stood ace hands.
5. **activeHandIndex after playerSplit:** `playerSplit` keeps `activeHandIndex = 0` (the split hand). The UI correctly shows hand 0 as active. After the player stands/busts hand 0, `advanceHand` moves to index 1. This is already tested.
6. **One split hand busts, other stands:** Dealer still plays. `resolveOutcomes` handles: bust hand → `player_bust`, non-bust hand → normal comparison. This is correct by design.
7. **ModeToggle resets drillStore but not gameStore:** The current `ModeToggle` component resets `drillStore` on mode switch (line 11 of `ModeToggle.tsx`). Phase 3 must add a reset for `gameStore` when switching to drill mode and for `drillStore` when switching to game mode. Update `ModeToggle` to also reset `useGameStore.setState({ gamePhase: 'idle', gameState: null, feedbackHistory: [], lastFeedback: null })` when switching to drill mode.

---

## Validation Architecture

Config `workflow.nyquist_validation` is not present in `.planning/config.json`. Standard `workflow.research: true` is set. Vitest 4.1.5 is in use.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.5 |
| Config file | `vite.config.ts` (test.environment: node, globals: true) |
| Quick run command | `npm test` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| MODE-02 | Player natural → outcome shown without action buttons | unit (hook) | `npm test` | Wave 0 |
| MODE-02 | Dealer plays to 17+ after player stands | unit (engine) | `npm test` | Partial (dealerPlay tests exist) |
| MODE-02 | Win/loss/push displayed per hand | unit (hook+store) | `npm test` | Wave 0 |
| MODE-02 | Split hands play sequentially, dealer plays after all | unit (engine) | `npm test` | Wave 0 |
| MODE-02 | Split aces get exactly one card, then dealer turn | unit (engine) | Exists (gameState.test.ts L319-338) | ✅ |

### Wave 0 Gaps

- [ ] `src/engine/__tests__/gameState.test.ts` — add: hard 17 stands (dealer), all-bust multi-hand still triggers dealer play, S17 while-loop regression
- [ ] `src/store/__tests__/gameStore.test.ts` — new file: verify initial state shape
- [ ] `src/hooks/__tests__/useGameActions.test.ts` — new file: dealNext natural path, submitAction triggers dealer after last hand, split bust mid-hand advances correctly

*(Existing 88 tests all remain green — Phase 3 adds new tests, does not modify existing ones except the optional dealerPlay while-loop fix)*

---

## Open Questions

1. **Per-card dealer animation:**
   - What we know: `dealerPlay()` is an atomic engine function drawing all cards at once
   - What's unclear: Whether the user wants to see dealer cards drawn one by one (better UX) or all at once (simpler code)
   - Recommendation: For Phase 3, draw all at once after `DEALER_HIT_DELAY_MS` pause. If per-card animation is desired, it requires splitting `dealerPlay` into a `dealerDrawOne` helper — defer to Phase 4 or later.

2. **OutcomeBanner wording for `player_bust`:**
   - What we know: `HandOutcome` has `player_bust` (not `dealer_win`). The outcome type accurately reflects what happened.
   - What's unclear: Whether to show "Bust" or "Dealer Wins" for the outcome label
   - Recommendation: Show "Bust" for `player_bust` (it's more informative for a trainer). Show "Dealer Wins" for `dealer_win`. Distinct labels help the player understand WHY they lost.

3. **StrategyChart visibility during dealer play:**
   - What we know: Chart is shown in drill mode during `showing_feedback` phase
   - What's unclear: Should the chart remain visible during `dealer_reveal`, `dealer_play`, and `outcome` in game mode?
   - Recommendation: Yes, keep chart visible throughout (highlight from `lastFeedback`). The player benefits from seeing the strategy chart while the dealer plays out. Only reset `highlightKey` to null when starting a new hand.

---

## Sources

### Primary (HIGH confidence)

- `src/engine/gameState.ts` — inspected directly: all FSM functions, phase types, outcome types, `dealerHoleCardRevealed` flag confirmed present (lines 1-332)
- `src/engine/hand.ts` — `calculateTotal`, `classifyHand`, `isNatural` confirmed (lines 1-67)
- `src/engine/__tests__/gameState.test.ts` — confirmed 37 tests covering dealerPlay (4), resolveOutcomes (6), afterDeal naturals (5), split aces (2), immutability (2)
- `src/store/drillStore.ts` — confirmed store shape, no actions pattern (lines 1-26)
- `src/hooks/useDrillActions.ts` — confirmed hook pattern: external setState, no actions in store (lines 1-67)
- `src/App.tsx` — confirmed Phase 3 placeholder at line 54-56; mode routing at line 45
- `src/components/FeedbackBanner/FeedbackBanner.tsx` — confirmed direct `useDrillStore` import (line 2), must be adapted for game mode
- `src/components/ModeToggle/ModeToggle.tsx` — confirmed drillStore reset on mode switch (line 11), missing gameStore reset
- `.planning/REQUIREMENTS.md` — confirmed MODE-02 is only Phase 3 requirement; FEED-01/02/03/04 are Phase 2 Complete
- `package.json` — no new installs needed; zustand 5.0.12, tailwind 4.2.4, vitest 4.1.5 already present

### Secondary (MEDIUM confidence)

- `gameState.ts` dealerPlay while-loop analysis — logic confirmed through manual trace; the bug and accidental correctness verified by reading the code and tracing through test assertions

---

## Metadata

**Confidence breakdown:**
- Engine API surface: HIGH — every function needed is confirmed in source with exact line numbers
- gameStore design: HIGH — follows exact established pattern from drillStore (verified)
- S17 bug: HIGH — traced manually; accidental correctness confirmed via test assertion at line 362
- Component reuse strategy: HIGH — FeedbackBanner coupling to drillStore confirmed (line 2); fix path is clear
- Pacing/animation: HIGH — no animation library exists or is needed; setTimeout pattern is standard
- Split sequencing: HIGH — verified against advanceHand implementation and existing tests
- Testing gaps: HIGH — existing tests identified by line number; Wave 0 additions are minimal

**Research date:** 2026-04-29
**Valid until:** 2026-05-29 (stable stack, 30-day window)

---

## RESEARCH COMPLETE
