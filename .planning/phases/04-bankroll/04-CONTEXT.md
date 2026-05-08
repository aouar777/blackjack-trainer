# Phase 4: Bankroll - Context

**Gathered:** 2026-04-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Customizable virtual bankroll for game mode. User sets a starting bankroll value, picks a bet amount before each game-mode hand, plays the hand, bankroll updates by win/loss math (1:1 win, 3:2 blackjack, 2x stake on doubles, push returns bet), persists in localStorage, and can be reset back to the configured starting value via an explicit user action with confirmation.

**In scope:**
- Game mode betting flow (per-hand bet sizing → bankroll deduct on deal → credit on resolve)
- localStorage persistence of bankroll AND user settings (starting value, min/max bet, chip denominations)
- Settings panel (gear icon in header) to customize bankroll values
- Reset action with inline "click again to confirm" safety pattern
- Split / double affordability gating (disable button when bankroll is insufficient — mirrors the existing strategy-action substitution contract from Plan 03-03)
- "You're bust" screen at bankroll = 0 with explicit reset prompt

**Out of scope (do NOT build in Phase 4):**
- Drill mode does NOT use bankroll. Drill stays purely strategy-correctness feedback. The mode toggle hides the bankroll chip when drill is active.
- Real-money handling, payment integration, chip purchase
- Bankroll history / transaction log
- Insurance bets
- 6:5 blackjack payouts (use standard 3:2 only)
- Sound effects, win-celebration animations, keyboard shortcuts (defer)

</domain>

<decisions>
## Implementation Decisions

### Bet UI flow
- Bet picker REPLACES the "Next Hand" button during the `outcome` phase (and on initial idle when entering game mode). User cannot deal a hand without a bet committed.
- Bet picker shows: chip-style quick-pick buttons (default denominations $1, $5, $25, $100, $500) + a custom numeric input. User taps a chip OR types an amount, then clicks "Deal Hand".
- Once a hand is dealt, the bet is locked for that hand — no editing mid-hand.
- Chip denominations are user-configurable in settings (see below).
- Bet must be ≥ min bet AND ≤ bankroll AND ≤ max bet (clamped/validated).

### Bankroll display
- Game-mode header gets an always-visible bankroll chip: "Bankroll: $X,XXX". Replaces or sits alongside the existing "X/Y correct" counter that game mode currently shows.
- Drill-mode header is unchanged (no bankroll chip).
- The chip updates immediately when bankroll changes — no animation required for Phase 4 (deferred to a polish iteration if desired).

### Settings panel
- A gear icon in the header (visible in both modes) opens a small settings panel.
- Settings exposed: starting bankroll value (default $1,000), min bet (default $1), max bet (default $500), chip denominations (default 1, 5, 25, 100, 500).
- Settings persist in localStorage independent of bankroll. They survive a bankroll reset.
- The "Reset bankroll" button lives at the bottom of this settings panel (see Reset below).

### Edge cases / affordability
- **Insufficient funds at bet time** (bankroll < min bet, or bankroll = 0): replace the bet picker with a "You're bust" screen that contains a clear "Reset bankroll" prompt. Drill mode still works normally during this state.
- **Split unaffordable** (bankroll - currentBet < currentBet): the Split action button is disabled with a tooltip / aria-label explaining "Not enough bankroll to split". The strategy-feedback layer continues to compute the raw correct action ('P') but the user cannot act on it. This mirrors the existing Plan 03-03 Bug C contract (raw strategy 'D'/'P' is substituted with 'H' for `effectiveCorrect` when unavailable, so feedback shows the actionable answer).
- **Double unaffordable** (bankroll < bet): same pattern — button disabled, feedback substitutes 'H' for 'D'.
- **Push** (player and dealer tie, including dealer-blackjack vs player-blackjack): bet is returned to bankroll (no profit, no loss).
- **Player blackjack**: bet × 1.5 net profit (bet returned + 1.5x bonus), i.e. bankroll moves +1.5×bet. Standard 3:2 payout.
- **Player bust / dealer-not-bust loss**: bet is forfeited (already deducted on deal — no further change at resolve).
- **Player win (non-blackjack)**: bet × 1 net profit, i.e. bankroll moves +bet (original deducted bet + matching win).
- **Double**: 2× bet deducted on action; resolves at 2x payout multiplier (e.g. doubled bet of $20: win = +$20 net, lose = -$20 net, push = $0).
- **Split**: each sub-hand carries its own bet (equal to the original). Bankroll deducts the second bet on Split action. Each sub-hand resolves independently.

### Reset behavior
- Reset button lives inside the settings panel (gear icon).
- **Inline confirmation pattern**: first click changes button label/style to "Click again to confirm" (destructive styling, e.g. red background) and arms a 3-second timer. A second click within that window performs the reset; otherwise the button reverts to its idle state.
- Reset action restores the bankroll to the configured starting value. **Settings (starting amount, chip denoms, min/max) are preserved** — they're "how I want to play", not "what I have".
- No auto-reset behavior. Reset is always an explicit user action.

### Persistence

> **RETRACTED 2026-05-08 by Quick Task 2.** The bullets below describe the ORIGINAL Phase 4 decision. The current behavior is: **bankroll resets to `settings.startingBankroll` on every page load — bankroll is NOT persisted to localStorage**. `settings` (startingBankroll, minBet, maxBet, chipDenominations) and `lastBet` continue to persist. Future agents: do NOT reintroduce bankroll persistence based on the bullets below. See `.planning/quick/2-reset-bankroll-to-startingbankroll-on-ea/` for rationale.

<details>
<summary>Original Phase 4 persistence decision (RETRACTED — historical only)</summary>

- Bankroll, starting bankroll, min bet, max bet, and chip denominations all persist via localStorage.
- On app first-load (no localStorage entry yet): use default settings (starting bankroll $1,000, min $1, max $500, chips 1/5/25/100/500). Bankroll initialized to starting bankroll.
- On subsequent loads: restore saved values verbatim. If bankroll = 0, show the "You're bust" screen on entering game mode (no auto-reset).

</details>

### Mode integration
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

</decisions>

<specifics>
## Specific Ideas

- The Plan 03-03 Bug C contract is the right precedent for affordability: `getCorrectAction` returns the pure strategy answer; the consumer (now also `useGameActions` + the affordability layer) substitutes 'H' when 'D' or 'P' is unavailable. Bankroll affordability becomes a third reason for unavailability alongside "not first 2 cards" and "already 4 hands".
- Standard 3:2 blackjack payout matches what the strategy chart was built against — keeps mental math consistent for the user.
- Inline confirmation ("Click again to confirm") is a pattern that mirrors GitHub's destructive-action UX. Familiar, low-disruption.

</specifics>

<deferred>
## Deferred Ideas

- **Stats / accuracy tracking** — the original Phase 4 plan; user explicitly chose bankroll instead. If desired later, can become a new phase.
- **Bankroll history view** (timeline of past hands and bankroll changes) — useful but separate scope.
- **Bet-sizing keyboard shortcuts** — power-user feature, defer.
- **Sound effects on bankroll changes** (chip clinks, big-win sting) — would be its own polish phase.
- **Big-win celebration animations** (confetti, etc.) — explicitly excluded from Phase 5 polish; same exclusion here.
- **Insurance bet UI** — out of project scope (PROJECT.md explicitly excludes).
- **6:5 blackjack payout option** — Phase 4 ships standard 3:2 only.
- **"Double for less" rule** — Phase 4 disables Double when unaffordable; allowing partial doubling is deferred.
- **Multi-currency / locale-specific formatting** — ship USD-style $ for v1.

</deferred>

---

*Phase: 04-bankroll*
*Context gathered: 2026-04-29*
