# Phase 4: Bankroll - Research

**Researched:** 2026-04-29
**Domain:** Zustand store architecture, localStorage persistence, React betting UI, affordability gating
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Bet UI flow**
- Bet picker REPLACES the "Next Hand" button during the `outcome` phase (and on initial idle when entering game mode). User cannot deal a hand without a bet committed.
- Bet picker shows: chip-style quick-pick buttons (default denominations $1, $5, $25, $100, $500) + a custom numeric input. User taps a chip OR types an amount, then clicks "Deal Hand".
- Once a hand is dealt, the bet is locked for that hand — no editing mid-hand.
- Chip denominations are user-configurable in settings (see below).
- Bet must be ≥ min bet AND ≤ bankroll AND ≤ max bet (clamped/validated).

**Bankroll display**
- Game-mode header gets an always-visible bankroll chip: "Bankroll: $X,XXX". Replaces or sits alongside the existing "X/Y correct" counter that game mode currently shows.
- Drill-mode header is unchanged (no bankroll chip).
- The chip updates immediately when bankroll changes — no animation required for Phase 4 (deferred to a polish iteration if desired).

**Settings panel**
- A gear icon in the header (visible in both modes) opens a small settings panel.
- Settings exposed: starting bankroll value (default $1,000), min bet (default $1), max bet (default $500), chip denominations (default 1, 5, 25, 100, 500).
- Settings persist in localStorage independent of bankroll. They survive a bankroll reset.
- The "Reset bankroll" button lives at the bottom of this settings panel (see Reset below).

**Edge cases / affordability**
- **Insufficient funds at bet time** (bankroll < min bet, or bankroll = 0): replace the bet picker with a "You're bust" screen that contains a clear "Reset bankroll" prompt. Drill mode still works normally during this state.
- **Split unaffordable** (bankroll - currentBet < currentBet): the Split action button is disabled with a tooltip / aria-label explaining "Not enough bankroll to split". The strategy-feedback layer continues to compute the raw correct action ('P') but the user cannot act on it. This mirrors the existing Plan 03-03 Bug C contract (raw strategy 'D'/'P' is substituted with 'H' for `effectiveCorrect` when unavailable, so feedback shows the actionable answer).
- **Double unaffordable** (bankroll < bet): same pattern — button disabled, feedback substitutes 'H' for 'D'.
- **Push** (player and dealer tie, including dealer-blackjack vs player-blackjack): bet is returned to bankroll (no profit, no loss).
- **Player blackjack**: bet × 1.5 net profit (bet returned + 1.5x bonus), i.e. bankroll moves +1.5×bet. Standard 3:2 payout.
- **Player bust / dealer-not-bust loss**: bet is forfeited (already deducted on deal — no further change at resolve).
- **Player win (non-blackjack)**: bet × 1 net profit, i.e. bankroll moves +bet (original deducted bet + matching win).
- **Double**: 2× bet deducted on action; resolves at 2x payout multiplier.
- **Split**: each sub-hand carries its own bet (equal to the original). Bankroll deducts the second bet on Split action. Each sub-hand resolves independently.

**Reset behavior**
- Reset button lives inside the settings panel (gear icon).
- **Inline confirmation pattern**: first click changes button label/style to "Click again to confirm" (destructive styling, e.g. red background) and arms a 3-second timer. A second click within that window performs the reset; otherwise the button reverts to its idle state.
- Reset action restores the bankroll to the configured starting value. **Settings (starting amount, chip denoms, min/max) are preserved** — they're "how I want to play", not "what I have".
- No auto-reset behavior. Reset is always an explicit user action.

**Persistence**
- Bankroll, starting bankroll, min bet, max bet, and chip denominations all persist via localStorage.
- On app first-load (no localStorage entry yet): use default settings (starting bankroll $1,000, min $1, max $500, chips 1/5/25/100/500). Bankroll initialized to starting bankroll.
- On subsequent loads: restore saved values verbatim. If bankroll = 0, show the "You're bust" screen on entering game mode (no auto-reset).

**Mode integration**
- Bankroll is **game-mode only**. Drill mode is functionally and visually unaffected by Phase 4.
- The bankroll chip in the header is only rendered when `mode === 'game'`.
- The settings panel is accessible in both modes (settings affect game mode; drill players might still want to configure them ahead of switching).

### Claude's Discretion

- Exact visual styling of bet picker, chip buttons, settings panel — Phase 5's polish patterns (rounded, soft shadows, hover scale) should propagate naturally.
- Position of the settings gear icon within the header (right side, near the mode toggle is fine).
- Default values can be tweaked if research finds better casino conventions (e.g. $1,000 starting / $5 min are reasonable defaults).
- Bankroll storage shape (single Zustand store vs new bankrollStore vs reuse uiStore) — planner can choose. Bias toward a separate `bankrollStore` for separation of concerns.
- How "You're bust" screen visually composes with existing GameTable layout — reasonable to render as a replacement card-area when applicable.
- Number formatting (commas, decimal places) — locale-default is fine; cents may be unnecessary if min bet is $1.
- Accessibility: ensure bet input has proper aria labels, settings panel has dialog semantics, "click again to confirm" announces appropriately to screen readers.

### Deferred Ideas (OUT OF SCOPE)

- **Stats / accuracy tracking** — the original Phase 4 plan; user explicitly chose bankroll instead. If desired later, can become a new phase.
- **Bankroll history view** (timeline of past hands and bankroll changes) — useful but separate scope.
- **Bet-sizing keyboard shortcuts** — power-user feature, defer.
- **Sound effects on bankroll changes** (chip clinks, big-win sting) — would be its own polish phase.
- **Big-win celebration animations** (confetti, etc.) — explicitly excluded.
- **Insurance bet UI** — out of project scope.
- **6:5 blackjack payout option** — Phase 4 ships standard 3:2 only.
- **"Double for less" rule** — Phase 4 disables Double when unaffordable; allowing partial doubling is deferred.
- **Multi-currency / locale-specific formatting** — ship USD-style $ for v1.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| BANK-01 | User can set a customizable starting bankroll value before playing in game mode | Settings panel in `SettingsPanel.tsx` writing to `bankrollStore.settings.startingBankroll`; persisted in localStorage |
| BANK-02 | User picks a bet before each game-mode hand; bankroll updates by win/loss/push/blackjack/double math on resolve | `BetPicker` component in `outcome`/`idle` phase; deduct in `dealNext`, credit in `scheduleNextDraw` resolve branch; per-hand bet multiplier tracks double; split deducts second bet in `submitAction` |
| BANK-03 | Bankroll persists across browser sessions via localStorage (RETRACTED 2026-05-08 by Quick Task 2 — bankroll resets to settings.startingBankroll on each load; only settings + lastBet persist) | `bankrollStore` uses manual `getItem`/`setItem` pattern; subscribe to store changes and write on every update |
| BANK-04 | User can reset bankroll to configured starting value via clear UI affordance with confirmation | Reset button in `SettingsPanel` with `useArmedConfirm` hook (3-second arm window, double-click pattern) |
</phase_requirements>

---

## Summary

Phase 4 adds a full virtual bankroll loop to game mode. The core data model is a new `bankrollStore` (Zustand, no built-in actions — matches the `drillStore`/`gameStore` no-actions pattern) that holds `bankroll: number`, `currentBet: number | null`, `handBets: number[]` (per-hand bet multiplier for doubles/splits), and `settings`. Manual localStorage persistence (read on init, subscribe+write on change) is the right approach because the project has no existing Zustand middleware and adding `zustand/middleware` `persist` is a valid but unnecessary dependency given the store's simplicity. `useGameActions` is extended at two splice points: `dealNext` deducts `currentBet` from bankroll; the `scheduleNextDraw` resolve branch (line 78–86 of `useGameActions.ts`) credits bankroll per outcome.

The bet UI replaces the "Next Hand" button currently in `OutcomeBanner.tsx` (lines 88–99). A new `<BetPicker>` component renders when `gamePhase === 'outcome' || gamePhase === 'idle'` and bankroll ≥ minBet; otherwise `<BustScreen>` renders in its place. The settings gear icon sits in `App.tsx`'s header row (line 64–70) alongside `<ModeToggle>`. A `<SettingsPanel>` overlay opens/closes via a `isPanelOpen` boolean in `uiStore` or local state. Affordability gating for Double/Split lives in `ActionButtons.tsx` (the React layer, not the engine), extending the existing `disabled={!isPlayerTurn || !canDouble}` pattern.

**Primary recommendation:** Implement `bankrollStore` as a separate Zustand store with manual localStorage hydration, extend `useGameActions` at the two identified splice points, and gate affordability entirely in the React layer (ActionButtons + useGameActions effectiveCorrect substitution).

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Zustand | ^5.0.12 (already installed) | bankrollStore state management | Already used for drillStore, gameStore, uiStore — same pattern, no new deps |
| React | ^19.2.5 (already installed) | BetPicker, BustScreen, SettingsPanel, BankrollChip components | Already the UI layer |
| Tailwind CSS | ^4.2.4 (already installed) | All new component styling | Already the styling system |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| localStorage (Web API) | Built-in | bankroll + settings persistence | Manual read/write — no new deps needed |
| Vitest | ^4.1.5 (already installed) | bankrollStore unit tests, useBankrollActions tests, BetPicker validation tests | Already the test runner |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Manual localStorage | `zustand/middleware` `persist` | `persist` requires adding `zustand/middleware` import and changes store creation syntax; for 2 fields + settings object, manual is simpler and already the project non-pattern |
| Separate `bankrollStore` | Extend `uiStore` | `uiStore` is 4 lines; mixing bankroll (game-mode-specific, persisted, complex) into a UI-mode-only store breaks single responsibility |
| `number` dollar amounts | Cents as integers | Min bet is $1, chip denominations are whole dollars — float math risk is real but contained; use `Math.round` at all arithmetic points; pure-cents conversion is overkill for this bet range |

**Installation:** No new packages required. All dependencies already in `package.json`.

---

## Architecture Patterns

### Recommended Project Structure

```
src/
├── store/
│   └── bankrollStore.ts          # NEW — Zustand store + localStorage init
├── hooks/
│   └── useBankrollActions.ts     # NEW — deduct/credit/bet/reset actions (no-actions-in-store pattern)
├── components/
│   ├── BetPicker/
│   │   ├── BetPicker.tsx         # NEW — chip buttons + custom input + Deal Hand button
│   │   └── ChipButton.tsx        # NEW — single chip denomination button
│   ├── Settings/
│   │   └── SettingsPanel.tsx     # NEW — gear icon overlay with form + reset
│   └── GameTable/
│       ├── BustScreen.tsx        # NEW — replaces BetPicker when bankroll < minBet
│       ├── OutcomeBanner.tsx     # MODIFIED — replace "Next Hand" button with <BetPicker> / <BustScreen>
│       └── ActionButtons.tsx     # MODIFIED — affordability gating for Double/Split
└── App.tsx                       # MODIFIED — gear icon + BankrollChip in header; SettingsPanel mount
```

### Pattern 1: bankrollStore Shape

**What:** Separate Zustand store, no built-in actions (matches drillStore/gameStore convention).
**When to use:** Always — this project never puts actions inside stores.

```typescript
// src/store/bankrollStore.ts

import { create } from 'zustand'

export interface BankrollSettings {
  startingBankroll: number   // default 1000
  minBet: number             // default 1
  maxBet: number             // default 500
  chipDenominations: number[] // default [1, 5, 25, 100, 500]
}

export interface BankrollStore {
  bankroll: number
  currentBet: number | null   // null = no bet placed yet for this hand
  handBets: number[]          // per-hand effective bet (index matches gameState.playerHands)
  settings: BankrollSettings
}

const STORAGE_KEY = 'blackjack-bankroll'

const DEFAULT_SETTINGS: BankrollSettings = {
  startingBankroll: 1000,
  minBet: 1,
  maxBet: 500,
  chipDenominations: [1, 5, 25, 100, 500],
}

function loadFromStorage(): Partial<BankrollStore> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Partial<BankrollStore>
  } catch {
    return {}
  }
}

function buildInitialState(): BankrollStore {
  const saved = loadFromStorage()
  const settings = { ...DEFAULT_SETTINGS, ...(saved.settings ?? {}) }
  return {
    bankroll: saved.bankroll ?? settings.startingBankroll,
    currentBet: null,
    handBets: [],
    settings,
  }
}

export const useBankrollStore = create<BankrollStore>()(() => buildInitialState())

// Subscribe and persist on every change (bankroll + settings only; currentBet/handBets are transient)
useBankrollStore.subscribe((state) => {
  try {
    const toSave = { bankroll: state.bankroll, settings: state.settings }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
  } catch {
    // Quota exceeded — silently swallow
  }
})
```

Key points:
- `STORAGE_KEY = 'blackjack-bankroll'` — does not collide with any existing store (drillStore, gameStore, uiStore all have no localStorage).
- `currentBet` and `handBets` are NOT persisted — they are in-flight state. On a page reload mid-hand, these reset to null/[]. This is the "interrupted hand = forfeit" decision (see Pitfall 7 below).
- Migration story: the `loadFromStorage` spreads saved `settings` on top of `DEFAULT_SETTINGS`, so any new field added to `BankrollSettings` later will safely get its default without breaking existing localStorage data.

### Pattern 2: useBankrollActions Hook

**What:** All mutations live in a hook, not the store — exact same pattern as `useDrillActions` and `useGameActions`.

```typescript
// src/hooks/useBankrollActions.ts

import { useBankrollStore } from '../store/bankrollStore'
import type { HandOutcome } from '../engine/gameState'

export function useBankrollActions() {
  function placeBet(amount: number) {
    const { bankroll, settings } = useBankrollStore.getState()
    const clamped = Math.max(settings.minBet, Math.min(settings.maxBet, amount))
    const safe = Math.min(clamped, bankroll)
    useBankrollStore.setState({ currentBet: safe })
  }

  function deductBetOnDeal() {
    // Called from useGameActions.dealNext — deduct currentBet from bankroll
    const { bankroll, currentBet } = useBankrollStore.getState()
    if (currentBet == null) return
    useBankrollStore.setState({
      bankroll: bankroll - currentBet,
      handBets: [currentBet],   // single hand to start
    })
  }

  function deductSplitBet() {
    // Called from useGameActions.submitAction on 'split' action
    const { bankroll, currentBet, handBets } = useBankrollStore.getState()
    if (currentBet == null) return
    useBankrollStore.setState({
      bankroll: bankroll - currentBet,
      handBets: [...handBets, currentBet],  // second hand gets same bet
    })
  }

  function deductDoubleBet(handIndex: number) {
    // Called from useGameActions.submitAction on 'double' action
    const { bankroll, handBets } = useBankrollStore.getState()
    const originalBet = handBets[handIndex] ?? 0
    const newHandBets = handBets.map((b, i) => i === handIndex ? b * 2 : b)
    useBankrollStore.setState({
      bankroll: bankroll - originalBet,  // deduct additional bet equal to original
      handBets: newHandBets,
    })
  }

  function creditOutcomes(outcomes: (HandOutcome | null)[]) {
    // Called once from scheduleNextDraw resolve branch
    const { handBets } = useBankrollStore.getState()
    let credit = 0
    outcomes.forEach((outcome, i) => {
      const bet = handBets[i] ?? 0
      switch (outcome) {
        case 'player_blackjack': credit += bet * 2.5; break  // bet returned + 1.5x profit
        case 'player_win':       credit += bet * 2;   break  // bet returned + 1x profit
        case 'push':             credit += bet * 1;   break  // bet returned
        case 'dealer_blackjack': credit += 0;         break  // loss (bet already deducted)
        case 'dealer_win':       credit += 0;         break  // loss
        case 'player_bust':      credit += 0;         break  // loss
        case null:               break
      }
    })
    const { bankroll } = useBankrollStore.getState()
    useBankrollStore.setState({
      bankroll: Math.round(bankroll + credit),  // Math.round guards float accumulation
      currentBet: null,    // reset for next hand
      handBets: [],
    })
  }

  function resetBankroll() {
    const { settings } = useBankrollStore.getState()
    useBankrollStore.setState({ bankroll: settings.startingBankroll })
  }

  function updateSettings(partial: Partial<BankrollSettings>) {
    const { settings } = useBankrollStore.getState()
    useBankrollStore.setState({ settings: { ...settings, ...partial } })
  }

  return { placeBet, deductBetOnDeal, deductSplitBet, deductDoubleBet, creditOutcomes, resetBankroll, updateSettings }
}
```

### Pattern 3: Bet Deduction / Credit Integration into useGameActions

**What:** Two splice points in `src/hooks/useGameActions.ts`.

**Splice point 1 — `dealNext` (line ~109):** After `useGameStore.setState(...)` sets `gamePhase: 'player_turn'` or `gamePhase: 'natural'`, call `deductBetOnDeal()`. For naturals, deduction still happens — the hand is played and resolves immediately. In the natural path (line 112–119), the gamePhase is set to `'natural'` without going through `scheduleNextDraw`, so `creditOutcomes` must also fire in the natural path. The simplest approach: after setting `gamePhase: 'natural'`, call `creditOutcomes(dealt.outcomes)` directly.

```typescript
// In dealNext(), natural branch — after useGameStore.setState for natural:
deductBetOnDeal()
creditOutcomes(dealt.outcomes)   // immediate resolve for naturals
```

```typescript
// In dealNext(), normal branch — after useGameStore.setState for player_turn:
deductBetOnDeal()
// (credit fires later in scheduleNextDraw)
```

**Splice point 2 — `scheduleNextDraw` resolve branch (lines 78–86):**

```typescript
if (!dealerShouldHit(state)) {
  const withOutcomes = resolveOutcomes(state)
  creditOutcomes(withOutcomes.outcomes)   // ADD THIS LINE
  useGameStore.setState({
    gamePhase: 'outcome',
    gameState: withOutcomes,
    ...
  })
  dealerTimerId = null
  return
}
```

**Splice point 3 — `submitAction` for 'split' (line ~165):** After `newEngineState = playerSplit(gameState)`, call `deductSplitBet()`.

**Splice point 4 — `submitAction` for 'double' (line ~164):** After `newEngineState = playerDouble(gameState)`, call `deductDoubleBet(gameState.activeHandIndex)`.

### Pattern 4: Payout Math Verification

**Confirmed from `gameState.ts` `afterDeal` (lines 91–96 and 106–112):**

```
Both naturals → outcome = 'push'          → credit = bet × 1     (bet returned, no profit)
Player natural, dealer no natural → 'player_blackjack' → credit = bet × 2.5
Player no natural, dealer natural → 'dealer_blackjack' → credit = 0  (loss)
```

**Confirmed from `resolveOutcomes` (lines 314–328):**
- `player_bust`: player total > 21 → credit = 0
- `player_win`: dealer busts OR player total > dealer total → credit = bet × 2
- `dealer_win`: dealer total > player total (and player not bust) → credit = 0
- `push`: totals equal → credit = bet × 1

Note: `resolveOutcomes` does NOT produce `dealer_blackjack` or `player_blackjack` — those only come from `afterDeal`. The `dealer_blackjack` outcome only appears in `outcomes[]` when set by `afterDeal` in the natural path. `resolveOutcomes` is only called through the `scheduleNextDraw` path (non-natural hands). Therefore:

- In `scheduleNextDraw` resolve branch: outcomes can only be `player_win`, `dealer_win`, `player_bust`, `push`
- In the natural path (direct `afterDeal`): outcomes can be `player_blackjack`, `dealer_blackjack`, `push`

The `creditOutcomes` function handles all six `HandOutcome` values but they appear in different paths. This is safe as written.

### Pattern 5: Per-Hand Bet Tracking for Splits and Doubles

**Problem:** When a player splits, they have two hands, each with the original bet. When they double on one split hand, that hand's effective bet is 2× the original. `resolveOutcomes` returns per-hand outcomes in `outcomes[]` indexed to match `playerHands[]`.

**Solution:** `handBets: number[]` in bankrollStore stores the effective bet per hand index, updated at each action:

- On `dealNext`: `handBets = [currentBet]`
- On `split` in `submitAction`: `handBets = [...handBets, currentBet]` — new hand gets same bet as original
- On `double` in `submitAction`: `handBets[activeHandIndex] *= 2` — that hand's bet doubles

When `creditOutcomes` runs, it iterates `outcomes.forEach((outcome, i) => { const bet = handBets[i] })` — the index alignment is guaranteed because both `outcomes[]` and `playerHands[]` use the same index scheme (confirmed in `playerSplit` lines 229–235 and `resolveOutcomes` line 314).

**Edge case — split then double:** Player splits hand 0 into hands [0, 1]. `handBets = [10, 10]`. Player doubles hand 0: `handBets = [20, 10]`. On resolve: hand 0 outcome uses bet 20, hand 1 outcome uses bet 10. Math is correct.

### Pattern 6: BetPicker Component Mount Point

**Where it goes:** `OutcomeBanner.tsx` currently renders a "Next Hand" button (lines 88–99). Phase 4 replaces that button area with either `<BetPicker>` or `<BustScreen>` conditional on bankroll vs minBet.

```typescript
// OutcomeBanner.tsx — bottom of return JSX, replace the <button onClick={dealNext}>Next Hand</button>:

const { bankroll, settings } = useBankrollStore()
const isBust = bankroll < settings.minBet

return (
  <div className="flex flex-col gap-3">
    {/* ...existing hand outcome cards... */}
    {isBust ? <BustScreen /> : <BetPicker />}
  </div>
)
```

Additionally, when `gamePhase === 'idle'` (first entry to game mode), `GameTable.tsx` currently calls `dealNext()` immediately in `useEffect`. With bankroll, it must NOT auto-deal on idle — it should show the bet picker instead. The `useEffect` guard changes:

```typescript
// GameTable.tsx — CHANGE: remove auto-deal on idle
// BEFORE: if (gamePhase === 'idle') { dealNext() }
// AFTER: remove this effect entirely — BetPicker handles the first deal
```

The `gamePhase === 'idle'` state becomes the "waiting for first bet" state. `BetPicker` renders (via `OutcomeBanner`? No — `OutcomeBanner` only renders for `outcome` and `natural` phases, line 48).

**Correction:** `OutcomeBanner` currently has `if (gamePhase !== 'outcome' && gamePhase !== 'natural') return null` (line 48). The `idle` phase is not handled by `OutcomeBanner`. A new approach is needed:

**Recommended approach:** Create a `<BetArea>` component that:
1. Renders when `gamePhase === 'idle' || gamePhase === 'outcome' || gamePhase === 'natural'`
2. If bust: shows `<BustScreen>`
3. If not bust: shows `<BetPicker>` with a "Deal Hand" button
4. `BetPicker`'s "Deal Hand" button calls `dealNext()` (the existing `useGameActions` export)
5. Mount `<BetArea>` in `GameTable.tsx` (replaces the `dealNext`-on-idle effect)

`OutcomeBanner` retains the outcome display cards but loses the "Next Hand" button. `BetArea` renders below it when in outcome/natural state.

### Pattern 7: ActionButtons Affordability Gating

**Where:** `src/components/GameTable/ActionButtons.tsx` (lines 29–30 currently: `const canDouble = availableActions.includes('double')` / `const canSplit = availableActions.includes('split')`).

**Engine stays pure.** `getAvailableActions` (in `gameState.ts`) does NOT receive bankroll. The affordability check is purely in the React layer:

```typescript
// ActionButtons.tsx additions:
import { useBankrollStore } from '../../store/bankrollStore'

const { bankroll, handBets, currentBet } = useBankrollStore()
const activeBet = handBets[gameState.activeHandIndex] ?? currentBet ?? 0

// Double unaffordable: bankroll < activeBet (can't match current effective bet)
const canAffordDouble = bankroll >= activeBet
// Split unaffordable: bankroll < currentBet (can't fund second hand)
const canAffordSplit = bankroll >= (currentBet ?? 0)

const canDouble = availableActions.includes('double') && canAffordDouble
const canSplit = availableActions.includes('split') && canAffordSplit
```

**effectiveCorrect substitution in useGameActions.submitAction (lines 140–146):** The existing Bug C contract already substitutes 'H' for 'D'/'P' when actions are unavailable. Bankroll affordability adds a third reason for unavailability. Extend the existing check:

```typescript
// Additional checks after existing unavailability checks:
const { bankroll, handBets, currentBet } = useBankrollStore.getState()
const activeBet = handBets[gameState.activeHandIndex] ?? currentBet ?? 0

if (rawCorrectAction === 'D' && (!available.includes('double') || bankroll < activeBet)) {
  effectiveCorrect = 'H'
}
if (rawCorrectAction === 'P' && (!available.includes('split') || bankroll < (currentBet ?? 0))) {
  effectiveCorrect = 'H'
}
```

### Pattern 8: Settings Panel

**Recommendation:** A modal overlay (not a drawer, not inline). Simplest approach that fits:
- Tailwind backdrop: `fixed inset-0 bg-black/40 z-50` on the backdrop div
- Panel: `fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm`
- Accessibility: `role="dialog"`, `aria-modal="true"`, `aria-labelledby="settings-title"`, `onKeyDown` ESC handler, `autoFocus` on first input
- No library needed. No focus-trap library needed (the modal is small; tabbing within is fine at this scope).

Open state: a local `useState<boolean>` in `App.tsx` or a field added to `uiStore`. Given the gear icon is in the header row of `App.tsx` and the panel mounts as a sibling of the full layout, `App.tsx` local state is cleanest.

### Pattern 9: BankrollChip in Header

**Current header (App.tsx lines 65–70):**
```tsx
<div className="flex items-center justify-between">
  <ModeToggle />
  {mode === 'drill' && (
    <span className="text-sm text-gray-600 font-medium">
      {correctCount}/{handsPlayed} correct ({pct}%)
    </span>
  )}
</div>
```

**Updated header pattern:**
```tsx
<div className="flex items-center justify-between">
  <ModeToggle />
  <div className="flex items-center gap-3">
    {mode === 'drill' && (
      <span className="text-sm text-gray-600 font-medium">
        {correctCount}/{handsPlayed} correct ({pct}%)
      </span>
    )}
    {mode === 'game' && <BankrollChip />}
    <button onClick={() => setSettingsOpen(true)} aria-label="Settings">
      {/* gear SVG icon */}
    </button>
  </div>
</div>
```

`BankrollChip` is a small component that reads `useBankrollStore()` and formats the bankroll as `$1,000`.

### Pattern 10: Reset Confirmation Hook

```typescript
// Inline in SettingsPanel — or extracted as a reusable hook:
function useArmedConfirm(onConfirm: () => void, armWindowMs = 3000) {
  const [armed, setArmed] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function handleClick() {
    if (armed) {
      onConfirm()
      setArmed(false)
      if (timerRef.current) clearTimeout(timerRef.current)
    } else {
      setArmed(true)
      timerRef.current = setTimeout(() => setArmed(false), armWindowMs)
    }
  }

  // Cleanup on unmount
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])

  return { armed, handleClick }
}
```

Usage in SettingsPanel:
```tsx
const { armed, handleClick } = useArmedConfirm(() => resetBankroll())

<button
  onClick={handleClick}
  className={armed ? 'bg-red-600 text-white ...' : 'bg-gray-200 text-gray-700 ...'}
  aria-live="polite"
>
  {armed ? 'Click again to confirm reset' : 'Reset bankroll'}
</button>
```

### Anti-Patterns to Avoid

- **Don't add actions to bankrollStore:** The project convention is strict — stores contain data only. All mutations go in hooks.
- **Don't call `deductBetOnDeal` more than once per hand:** `dealNext` runs once per hand. No re-render risk because `deductBetOnDeal` is called in the hook function body (not in a useEffect or render), but if `dealNext` were ever called twice for a single hand, the bankroll would be double-deducted. Guard: `if (currentBet == null) return` in `deductBetOnDeal`.
- **Don't deduct bet in `submitAction` for hit/stand/regular actions:** Only deduct on `dealNext` (initial bet), `split` (second hand bet), and `double` (additional bet).
- **Don't call `creditOutcomes` from `useGameStore`'s resolve path more than once:** The `scheduleNextDraw` resolve branch fires exactly once per hand. Idempotency is guaranteed by the `dealerTimerId = null` guard.
- **Don't auto-reset bankroll on mode switch:** `ModeToggle.tsx` (lines 13–24) resets drillStore and gameStore on mode switch. bankrollStore must NOT be reset there.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Payout math | Custom outcome→multiplier switch | The `creditOutcomes` switch pattern as specified | The six HandOutcome enum values are the complete set; the mapping is trivial |
| localStorage persistence | Zustand `persist` middleware | Manual subscribe+write (see bankrollStore pattern) | No new dependency; the store's simple shape doesn't benefit from middleware complexity |
| Settings form validation | Custom validation library | Inline `Math.max`/`Math.min` clamp at write time | Min/max/bankroll bounds are straightforward numeric comparisons |
| Modal focus trap | `focus-trap-react` or similar | Minimal native `onKeyDown` for ESC | The settings panel is small; full focus-trap library is overkill for this scope |

**Key insight:** This phase's complexity is in the deduction/credit timing and the per-hand bet tracking — not in any individual component or library. Get the splice points right and the rest is straightforward UI.

---

## Common Pitfalls

### Pitfall 1: Double-Deduction on Re-Render
**What goes wrong:** `deductBetOnDeal()` is called inside `dealNext()`, which is a regular function — not a side effect. If something triggered `dealNext` twice (a React StrictMode double-invoke, for example), bankroll would be deducted twice.
**Why it happens:** `useGameActions()` returns `dealNext` as a closure. StrictMode double-invokes effects, but `dealNext` is triggered by user click (the "Deal Hand" button in BetPicker), not a useEffect. StrictMode double-invoke does not apply to event handlers.
**How to avoid:** The `BetArea`/`BetPicker` "Deal Hand" button must be the only place `dealNext` is called in game mode. Remove the existing `useEffect` in `GameTable.tsx` that calls `dealNext()` on `gamePhase === 'idle'` — that auto-deal is incompatible with the bet-before-deal flow.
**Warning signs:** Bankroll drops by 2× currentBet on first deal.

### Pitfall 2: Bet Not Deducted for Natural Hands
**What goes wrong:** Natural hands (player or dealer blackjack) bypass `scheduleNextDraw` entirely. If `deductBetOnDeal` is called but `creditOutcomes` is only in `scheduleNextDraw`, naturals never credit.
**Why it happens:** `dealNext` sets `gamePhase: 'natural'` and returns early (lines 111–119 of `useGameActions.ts`) — the dealer loop never runs.
**How to avoid:** In the natural branch of `dealNext`, call both `deductBetOnDeal()` AND `creditOutcomes(dealt.outcomes)` before returning. Verify: `dealt.outcomes[0]` is set by `afterDeal` — it will be `'player_blackjack'`, `'dealer_blackjack'`, or `'push'`.
**Warning signs:** After a natural, bankroll stays at `bankroll - bet` forever (never credited back).

### Pitfall 3: handBets Index Drift After Split
**What goes wrong:** Player splits hand 0 into [hand0, hand1]. `handBets = [bet, bet]`. Player then splits hand 1 into [hand0, hand1', hand1'']. `handBets` is pushed to `[bet, bet, bet]`. But the engine's `playerSplit` inserts the new hands at `activeHandIndex` (confirmed lines 226–235 of `gameState.ts`). If `handBets` is always appended at the end (`[...handBets, currentBet]`), it stays in sync only if splits always happen on the last hand.
**Why it happens:** `deductSplitBet` appends to `handBets`. But `playerSplit` inserts at `activeHandIndex`, not at the end.
**How to avoid:** `deductSplitBet` must insert at `activeHandIndex` too:
```typescript
function deductSplitBet(activeHandIndex: number) {
  const { bankroll, handBets, currentBet } = useBankrollStore.getState()
  if (currentBet == null) return
  const newHandBets = [
    ...handBets.slice(0, activeHandIndex + 1),
    currentBet,
    ...handBets.slice(activeHandIndex + 1),
  ]
  useBankrollStore.setState({ bankroll: bankroll - currentBet, handBets: newHandBets })
}
```
`deductSplitBet(gameState.activeHandIndex)` is called from `submitAction` after `playerSplit`.
**Warning signs:** After split+double, one hand's payout math is wrong (off by one hand).

### Pitfall 4: Mode Switch Mid-Hand — In-Flight Bet Handling
**What goes wrong:** User has placed bet, hand is in `dealer_play`, they switch modes. `cancelDealerTimer()` fires (ModeToggle.tsx line 4), stopping the dealer loop. `creditOutcomes` never fires. `bankroll` stays at `bankroll - bet`. On returning to game mode, the bankroll is permanently reduced by the abandoned bet.
**Why it happens:** The gameStore resets to `idle` on mode switch (ModeToggle.tsx line 18). The bankrollStore does not.
**How to avoid:** Decision required (see Open Questions). Recommended: **forfeit the in-flight bet on mode switch** — this mirrors casino behavior (walking away mid-hand forfeits). In `ModeToggle.handleSetMode`, after canceling the dealer timer and resetting the game/drill stores, also call `useBankrollStore.setState({ currentBet: null, handBets: [] })` to clear the in-flight tracking (the bankroll deduction stays — bet is forfeited). Do NOT credit it back.
**Warning signs:** Bankroll increases unexpectedly after mode-switching mid-hand.

### Pitfall 5: Browser Refresh Mid-Hand
**What goes wrong:** User places bet ($50), hand is dealt. `bankroll = starting - 50` is persisted to localStorage. User refreshes. `gameState` is lost (gameStore has no persistence). On reload, bankroll is $50 short with no hand in progress.
**Why it happens:** `bankrollStore` persists `bankroll` on every change. The deduction fires on `deductBetOnDeal`. The browser refresh clears in-memory state but not localStorage.
**How to avoid:** Accept "interrupted hand = forfeit" as the explicit design decision. The alternative (persisting in-flight game state) is out of Phase 4 scope. Document this in the `BustScreen` copy if bankroll hits 0 due to an interrupted hand.
**Warning signs:** User reports "I lost money without playing" after a refresh. Accept this as known behavior for v1.

### Pitfall 6: Float Arithmetic
**What goes wrong:** `bankroll = 10.00`, bet = `3.33` (hypothetical). After `bankroll - 3.33 + 3.33`, result may be `9.999999999999998`.
**Why it happens:** IEEE 754 float arithmetic.
**How to avoid:** Two defenses:
1. Chip denominations are whole-dollar integers (1, 5, 25, 100, 500) and min bet is $1. The custom input should clamp to whole numbers (`Math.round` on input). All arithmetic stays on integers.
2. `Math.round` in `creditOutcomes` as a final backstop.
3. The `3:2` payout for blackjack on an odd bet (e.g., bet $5 → credit $12.50) is the only non-integer case. Accept half-dollar precision (standard in real casinos). `Math.round` would give $13; use `Math.floor(bet * 2.5)` or keep as-is with `toFixed(2)` display.
**Recommendation:** Round bet input to whole dollars at input validation; keep bankroll as integer dollars; for the `player_blackjack` `× 2.5` credit, use `Math.floor` to avoid half-cents.

### Pitfall 7: BetPicker Not Shown on Initial `idle` Phase
**What goes wrong:** `OutcomeBanner` only renders for `outcome` and `natural` phases (line 48). On initial game mode entry, `gamePhase === 'idle'` — no bet picker is shown, and the current auto-deal fires immediately.
**Why it happens:** The current `GameTable.tsx` useEffect deals on `idle`. With bankroll, idle = "waiting for bet".
**How to avoid:** 
1. Remove the `if (gamePhase === 'idle') { dealNext() }` useEffect from `GameTable.tsx`.
2. Create a `<BetArea>` component that renders when `gamePhase === 'idle' || gamePhase === 'outcome' || gamePhase === 'natural'`, showing BetPicker or BustScreen as appropriate.
3. Mount `<BetArea>` in `GameTable.tsx` below `<OutcomeBanner>`.
**Warning signs:** Game mode enters immediately without allowing the user to place a bet; or the BetPicker never appears on game mode entry.

---

## Code Examples

### BetPicker Validation

```typescript
// Validated bet amount — called on "Deal Hand" click
function commitBet(rawAmount: number): number | null {
  const { bankroll, settings } = useBankrollStore.getState()
  const { minBet, maxBet } = settings
  const rounded = Math.round(rawAmount)  // whole dollars only
  if (rounded < minBet) return null      // invalid — show error
  if (rounded > maxBet) return null      // invalid — show error
  if (rounded > bankroll) return null    // insufficient funds
  return rounded
}
```

### localStorage Key Collision Check

Existing localStorage usage in this codebase: **none**. drillStore, gameStore, and uiStore are all plain Zustand without persistence. Key `'blackjack-bankroll'` is safe to use without collision risk. For future migration resilience, if a `version` field is added later:

```typescript
// loadFromStorage with version guard:
const saved = JSON.parse(raw) as { version?: number; bankroll?: number; settings?: BankrollSettings }
if (!saved.version || saved.version < CURRENT_VERSION) {
  // migrate or discard
}
```

### BustScreen

```tsx
// src/components/GameTable/BustScreen.tsx
export function BustScreen() {
  const { resetBankroll } = useBankrollActions()
  return (
    <div className="rounded-xl p-6 bg-red-50 border border-red-200 text-center">
      <p className="text-lg font-bold text-red-800 mb-2">You're bust!</p>
      <p className="text-sm text-gray-600 mb-4">
        Your bankroll has run out. Reset to start again.
      </p>
      <button
        onClick={resetBankroll}
        className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700"
      >
        Reset bankroll
      </button>
    </div>
  )
}
```

Note: `BustScreen` has a direct reset button (no double-confirm needed here — this is the non-settings path, and it's a recovery action, not a destructive one). The settings panel reset uses the double-confirm pattern.

---

## Open Questions

1. **Mode-switch mid-hand: forfeit or refund?**
   - What we know: `cancelDealerTimer` fires on mode switch; gameStore resets to idle; bankroll was already deducted.
   - What's unclear: Should the user get their bet back when they switch modes mid-hand?
   - Recommendation: **Forfeit** — no refund. This is simpler, matches casino behavior, and avoids a "free exit" exploit. Clear bankrollStore in-flight state (`currentBet: null, handBets: []`) in ModeToggle. Document as known behavior.

2. **`handBets` initialization for the natural path**
   - What we know: `deductBetOnDeal` sets `handBets: [currentBet]`. `creditOutcomes(dealt.outcomes)` is called immediately after for naturals.
   - What's unclear: Is `handBets` guaranteed to be `[currentBet]` at the time `creditOutcomes` runs for naturals?
   - Recommendation: Call `deductBetOnDeal()` before `creditOutcomes()` in the natural branch. Both are synchronous — order is guaranteed.

3. **BetArea rendering during `natural` phase**
   - What we know: `OutcomeBanner` renders for `outcome` AND `natural` (line 48). The natural phase shows outcome cards. After a natural, the user needs to see the outcome AND then place a new bet.
   - What's unclear: Is `natural` state a terminal state? Looking at `GameTable.tsx`, `OutcomeBanner` renders for both. The "Next Hand" button in `OutcomeBanner` works for both. After bankroll: `BetArea` must render for both too.
   - Recommendation: `BetArea` renders for `gamePhase === 'idle' || gamePhase === 'outcome' || gamePhase === 'natural'`. This is consistent with the current OutcomeBanner render condition.

---

## Validation Architecture

> `workflow.nyquist_validation` is not present in `.planning/config.json` (the config has `workflow.research`, `workflow.plan_check`, `workflow.verifier` only). Treating as **not enabled** — skipping full Validation Architecture section. Test requirements are listed below for the planner's reference.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest ^4.1.5 |
| Config file | `vite.config.ts` (test: `{ environment: 'node', globals: true }`) |
| Quick run command | `npx vitest run` |
| Full suite command | `npx vitest run` |
| Current passing tests | 130 tests across 8 test files |

### New Test Files Required

| File | Covers | Test Type |
|------|--------|-----------|
| `src/store/__tests__/bankrollStore.test.ts` | Store shape, localStorage hydration, persistence subscribe | Unit |
| `src/hooks/__tests__/useBankrollActions.test.ts` | deductBetOnDeal, creditOutcomes per HandOutcome, split/double math | Unit |
| `src/hooks/__tests__/useGameActions.bankroll.test.ts` | dealNext deducts bet, natural credits immediately, double deducts, split deducts | Integration |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Test Command |
|--------|----------|-----------|--------------|
| BANK-01 | updateSettings changes startingBankroll, persists to localStorage | Unit | `npx vitest run src/store/__tests__/bankrollStore.test.ts` |
| BANK-02 | creditOutcomes(player_blackjack, bet=10) → bankroll += 25 | Unit | `npx vitest run src/hooks/__tests__/useBankrollActions.test.ts` |
| BANK-02 | creditOutcomes(player_win, bet=10) → bankroll += 20 | Unit | same |
| BANK-02 | creditOutcomes(push, bet=10) → bankroll += 10 | Unit | same |
| BANK-02 | creditOutcomes(dealer_win/player_bust/dealer_blackjack, bet=10) → bankroll += 0 | Unit | same |
| BANK-02 | double: handBets[0] doubles, bankroll decremented by original bet | Unit | same |
| BANK-02 | split: handBets grows, bankroll decremented by currentBet | Unit | same |
| BANK-03 | bankrollStore loads saved value from localStorage on init (RETRACTED 2026-05-08 by Quick Task 2 — bankroll always resets to settings.startingBankroll on init; only settings + lastBet hydrate from storage) | Unit | `npx vitest run src/store/__tests__/bankrollStore.test.ts` |
| BANK-03 | bankrollStore.subscribe writes to localStorage on state change (RETRACTED 2026-05-08 by Quick Task 2 — subscribe writes only `{ settings, lastBet }`; bankroll is not persisted) | Unit | same |
| BANK-04 | resetBankroll() restores bankroll to settings.startingBankroll | Unit | `npx vitest run src/hooks/__tests__/useBankrollActions.test.ts` |
| BANK-04 | resetBankroll() preserves settings | Unit | same |

### Wave 0 Gaps

- [ ] `src/store/__tests__/bankrollStore.test.ts` — covers BANK-01, BANK-03 (localStorage mock via `vi.stubGlobal('localStorage', ...)`) — BANK-03 RETRACTED 2026-05-08 by Quick Task 2: tests rewritten to assert bankroll resets to startingBankroll on each load.
- [ ] `src/hooks/__tests__/useBankrollActions.test.ts` — covers BANK-02, BANK-04
- [ ] `src/hooks/__tests__/useGameActions.bankroll.test.ts` — covers BANK-02 integration (deduct on deal, credit on resolve, natural credit)

---

## Sources

### Primary (HIGH confidence)

- Direct code reading of `src/hooks/useGameActions.ts` — confirmed splice points at lines 78–86 (resolve), 111–119 (natural), 162–165 (split/double)
- Direct code reading of `src/engine/gameState.ts` — confirmed `resolveOutcomes` outcome set, `afterDeal` natural outcome set, `playerSplit` insertion index behavior
- Direct code reading of `src/store/drillStore.ts`, `gameStore.ts`, `uiStore.ts` — confirmed no-actions pattern, no existing localStorage usage
- Direct code reading of `src/App.tsx` — confirmed header structure at lines 64–70
- Direct code reading of `src/components/GameTable/ActionButtons.tsx` — confirmed existing Double/Split disable pattern at lines 29–30
- Direct code reading of `src/components/GameTable/OutcomeBanner.tsx` — confirmed "Next Hand" button at lines 88–99, render gate at line 48
- Direct code reading of `src/components/GameTable/GameTable.tsx` — confirmed auto-deal useEffect on idle (line 16) that must be removed
- `npx vitest run` — confirmed 130 tests passing, 8 test files, `environment: 'node'`
- `package.json` — confirmed no existing persistence/middleware deps, Zustand ^5.0.12

### Secondary (MEDIUM confidence)

- Zustand v5 subscribe API: `store.subscribe(callback)` — available in Zustand 5 (same API as v4). Used here for localStorage persistence. Pattern verified against existing codebase use of `useGameStore.getState()` and `setState()` patterns.

### Tertiary (LOW confidence)

- None — all findings are derived from direct codebase inspection.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries already installed, no new deps required
- Architecture: HIGH — based on direct code reading of all splice points and existing patterns
- Pitfalls: HIGH — derived from direct code inspection (gameState.ts natural path, useGameActions.ts timer loop, playerSplit insertion logic)
- Payout math: HIGH — confirmed against gameState.ts `resolveOutcomes` and `afterDeal` source

**Research date:** 2026-04-29
**Valid until:** Stable — this codebase is the source of truth, not a third-party library. Valid until the files named above change.

---

## RESEARCH COMPLETE
