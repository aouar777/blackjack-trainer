# Phase 1: Engine and Strategy - Research

**Researched:** 2026-04-27
**Domain:** Pure TypeScript game engine — card/deck/hand logic, FSM state modeling, basic strategy lookup table
**Confidence:** HIGH

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| ENG-01 | 6-deck shoe can be created, shuffled, and dealt from; cards are correctly typed with suit and value | Deck creation pattern, Fisher-Yates shuffle, Card type with `suit` and `rank` |
| ENG-02 | Hit, Stand, Double, Split buttons enable/disable contextually (split only on pairs, double only on first two cards) | `classifyHand()` determines pair; hand array length determines double eligibility; FSM phase gates all actions |
| ENG-03 | Hand totals display correctly as hard vs soft (e.g. "Soft 17" vs "Hard 17") | `calculateTotal()` pure function returns `{ total, isSoft }`, never stored as mutable state |
| ENG-04 | Dealer upcard visible, hole card hidden until dealer turn | FSM `dealing` → `player_turn` → `dealer_turn` explicit phase; dealer hand array has 2 cards, second concealed during `player_turn` |
| ENG-05 | Natural blackjack detected and resolved before action buttons appear | `isNatural(hand)` check immediately after deal; FSM transitions to `resolving` before `player_turn` if natural found |
| FEED-05 | Strategy lookup table matches 6-deck, dealer stands soft 17, double after split rules exactly | Full 6-deck S17 DAS table verified from blackjack-strategy.co; cross-reference data included below |
</phase_requirements>

---

## Summary

Phase 1 builds the entire pure TypeScript engine layer — no React, no DOM, no styling. Every other phase depends on this foundation being correct. The critical insight from prior research: all three highest-recovery-cost bugs (ace counting errors, split hand model incompleteness, natural blackjack omission) live in this layer. Fixing them post-UI requires touching every component that renders hand state. Fixing them here is a pure function edit.

The engine has two distinct responsibilities: (1) game mechanics — a 6-deck shoe, card types, hand total computation, hand classification, natural detection, FSM state transitions, and split hand modeling — and (2) strategy lookup — a static typed constant covering all ~270 cells of the 6-deck S17 DAS chart plus a `getCorrectAction()` pure function. These responsibilities are separated into `engine/` (mechanics) and `data/basicStrategy.ts` (strategy constant) as recommended by the architecture research.

The recommended test approach is Vitest 4 configured alongside Vite, targeting pure functions with no DOM dependency (`environment: 'node'` for engine tests). The strategy table must be sourced from the ruleset-specific chart (6-deck, S17, DAS, no surrender) — the table differs from H17 charts in approximately 5-10 cells and from single-deck charts in many more. The verified table is documented in the Code Examples section below.

**Primary recommendation:** Build the engine as pure TypeScript functions in `src/engine/`, unit-test each module independently with Vitest before wiring any UI, and model player state as `hands: Hand[]` with `activeHandIndex` from the very first line of code.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| TypeScript | 6.x | Type-safe game logic (Card, Hand, GamePhase enums) | Vite transpiles natively; zero config overhead; strict types catch strategy lookup key mismatches at compile time |
| Vite | 8.x | Project scaffolding, dev server, build | React team's recommendation for client-side SPAs; `react-ts` template sets up TS + React in one command |
| Vitest | 4.x | Unit test runner for pure engine functions | Shares Vite config; no separate babel/jest setup; fastest cold starts for Vite projects |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @testing-library/react | 16.x | Component testing (Phase 2+) | Not needed for Phase 1 — engine tests use plain Vitest assertions, no DOM |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Vitest | Jest | Jest requires separate babel config for Vite projects; slower; use only if leaving Vite ecosystem |
| Static strategy table | Runtime EV computation | Runtime computation is unnecessary complexity; basic strategy is deterministic and pre-computed; static lookup is O(1) and auditable |

**Installation (Phase 1 only — engine + tests):**

```bash
# Scaffold project
npm create vite@latest blackjack-trainer -- --template react-ts
cd blackjack-trainer

# Install Vitest for engine testing
npm install -D vitest

# Add test script to package.json
# "test": "vitest run"
# "test:watch": "vitest"
```

Vitest configuration in `vite.config.ts`:

```typescript
/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node', // Engine tests need no DOM
    globals: true,
  },
})
```

---

## Architecture Patterns

### Recommended Project Structure (Phase 1 scope)

```
src/
├── engine/
│   ├── card.ts              # Card type, suit/rank enums, value helpers
│   ├── deck.ts              # 6-deck shoe creation, Fisher-Yates shuffle, deal()
│   ├── hand.ts              # Hand type, calculateTotal(), classifyHand(), isNatural()
│   ├── strategy.ts          # getCorrectAction() — queries basicStrategy.ts
│   └── gameState.ts         # GamePhase type, GameState interface, transition()
├── data/
│   └── basicStrategy.ts     # Static strategy constant (6-deck S17 DAS)
└── engine/
    └── __tests__/
        ├── card.test.ts
        ├── deck.test.ts
        ├── hand.test.ts
        ├── strategy.test.ts
        └── gameState.test.ts
```

Tests co-located with engine in `src/engine/__tests__/` or in a top-level `tests/` directory — either works with Vitest defaults.

### Pattern 1: Card as Immutable Value Object

**What:** A `Card` is a plain TypeScript object with `suit` and `rank`. All value computation is done by functions that receive a card, never stored on the card itself.

**When to use:** Always. Storing computed values (e.g., `numericValue`) on the card object forces recalculation when ace value must flip — impossible if the card is frozen.

**Example:**

```typescript
// src/engine/card.ts
export type Suit = 'clubs' | 'diamonds' | 'hearts' | 'spades';
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  suit: Suit;
  rank: Rank;
}

/** Returns the base blackjack value: face cards = 10, ace = 11, others = pip value */
export function cardValue(card: Card): number {
  if (card.rank === 'A') return 11;
  if (['J', 'Q', 'K'].includes(card.rank)) return 10;
  return parseInt(card.rank, 10);
}
```

### Pattern 2: Hand Total as Pure Computed Function

**What:** `calculateTotal(cards: Card[])` sums all cards with aces as 11, then reduces by 10 for each ace (one at a time) while total exceeds 21. Returns `{ total: number, isSoft: boolean }`.

**When to use:** Always — never store the running total as mutable state. Recompute from the card array on every render.

**Critical invariant:** `isSoft` is `true` only when at least one ace is still being counted as 11 (i.e., total ≤ 21 with an ace at 11). After downgrade, `isSoft` becomes `false`.

**Example:**

```typescript
// src/engine/hand.ts
import { Card, cardValue } from './card';

export interface HandTotal {
  total: number;
  isSoft: boolean;
}

export function calculateTotal(cards: Card[]): HandTotal {
  let total = cards.reduce((sum, c) => sum + cardValue(c), 0);
  let aces = cards.filter(c => c.rank === 'A').length;
  
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  
  // isSoft: at least one ace is still valued as 11
  const acesUsedAs11 = cards.filter(c => c.rank === 'A').length - (cards.filter(c => c.rank === 'A').length - aces);
  // Simpler: isSoft iff any ace remains counting as 11 (i.e., we didn't exhaust all aces in reduction)
  const originalAces = cards.filter(c => c.rank === 'A').length;
  const reducedAces = originalAces - aces; // how many aces were reduced from 11 to 1
  const isSoft = originalAces > reducedAces; // at least one ace still counts as 11
  
  return { total, isSoft };
}
```

Correct implementation simplified:

```typescript
export function calculateTotal(cards: Card[]): HandTotal {
  let total = 0;
  let softAces = 0; // aces currently counted as 11

  for (const card of cards) {
    if (card.rank === 'A') {
      total += 11;
      softAces += 1;
    } else {
      total += cardValue(card);
    }
  }

  while (total > 21 && softAces > 0) {
    total -= 10;
    softAces -= 1;
  }

  return { total, isSoft: softAces > 0 };
}
```

**Required unit tests:**
```
A+7       → { total: 18, isSoft: true  }   // Soft 18
A+7+5     → { total: 13, isSoft: false }   // Hard 13 (ace downgraded)
A+A       → { total: 12, isSoft: true  }   // Soft 12
A+A+9     → { total: 21, isSoft: true  }   // Soft 21? No — A(11)+A(1)+9 = 21, one ace as 11
A+A+A     → { total: 13, isSoft: true  }   // A(11)+A(1)+A(1) = 13, one ace as 11
A+K+5     → { total: 16, isSoft: false }   // Hard 16
K+K       → { total: 20, isSoft: false }   // Hard 20
```

Note on `A+A+9`: total = 11+11+9 = 31 → reduce: 31-10 = 21, softAces=1 → 21 ≤ 21, stop. Result: `{ total: 21, isSoft: true }`.

### Pattern 3: Hand Classification

**What:** `classifyHand(cards: Card[])` determines whether to look up strategy in hard totals, soft totals, or pairs table.

**Why it exists as a single function:** Feedback text, chart highlight key, and stat bucket ALL call this one function. Duplication is the root cause of Pitfall 5 (classification drift).

**Example:**

```typescript
// src/engine/hand.ts
export type HandType = 'pair' | 'soft' | 'hard';

export interface HandClassification {
  type: HandType;
  playerTotal: number; // For display and lookup
  isSoft: boolean;
}

export function classifyHand(cards: Card[]): HandClassification {
  const { total, isSoft } = calculateTotal(cards);

  // Pair: exactly 2 cards of same rank
  if (cards.length === 2 && cards[0].rank === cards[1].rank) {
    return { type: 'pair', playerTotal: total, isSoft: false };
  }

  if (isSoft) {
    return { type: 'soft', playerTotal: total, isSoft: true };
  }

  return { type: 'hard', playerTotal: total, isSoft: false };
}
```

### Pattern 4: Natural Blackjack Detection

**What:** `isNatural(cards: Card[])` returns `true` when the hand has exactly 2 cards, an ace, and a 10-value card.

**Sequencing contract:** After dealing, the FSM checks player natural FIRST, before offering any actions. Then checks dealer natural if dealer shows A or 10-value.

**Example:**

```typescript
// src/engine/hand.ts
export function isNatural(cards: Card[]): boolean {
  if (cards.length !== 2) return false;
  const hasAce = cards.some(c => c.rank === 'A');
  const hasTenValue = cards.some(c => ['10', 'J', 'Q', 'K'].includes(c.rank));
  return hasAce && hasTenValue;
}
```

### Pattern 5: Split Hand State — Hands Array from Day One

**What:** Player state is always `hands: Hand[]` with `activeHandIndex: number`, even when there is only one hand. Split creates a second Hand in the array; `activeHandIndex` advances after stand.

**Why:** The most expensive post-hoc refactor in this domain. If built as a single `hand` variable, every component that renders player state must be rewritten. If built as `hands[0]` from the start, split is additive — push a new Hand, advance index.

**Example:**

```typescript
// src/engine/gameState.ts
import { Card } from './card';

export interface Hand {
  cards: Card[];
  splitAce: boolean; // True for hands created by splitting aces — enforces no-hit, no-re-split
}

export type GamePhase =
  | 'idle'
  | 'dealing'
  | 'player_turn'
  | 'dealer_turn'
  | 'resolving';

export interface GameState {
  phase: GamePhase;
  shoe: Card[];           // Remaining deck cards
  playerHands: Hand[];
  activeHandIndex: number;
  dealerHand: Hand;
  dealerHoleCardRevealed: boolean;
}
```

### Pattern 6: 6-Deck Shoe Creation and Fisher-Yates Shuffle

**What:** Create 312 cards (52 x 6), shuffle in-place with Fisher-Yates, deal from the end of the array.

**Example:**

```typescript
// src/engine/deck.ts
import { Card, Suit, Rank } from './card';

const SUITS: Suit[] = ['clubs', 'diamonds', 'hearts', 'spades'];
const RANKS: Rank[] = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];

export function createShoe(numDecks = 6): Card[] {
  const cards: Card[] = [];
  for (let d = 0; d < numDecks; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({ suit, rank });
      }
    }
  }
  return shuffle(cards);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function dealCard(shoe: Card[]): { card: Card; remainingShoe: Card[] } {
  if (shoe.length === 0) throw new Error('Shoe is empty');
  const card = shoe[shoe.length - 1];
  return { card, remainingShoe: shoe.slice(0, -1) };
}
```

### Pattern 7: Strategy Lookup — Static Typed Constant

**What:** The strategy table lives in `data/basicStrategy.ts` as a typed static constant. `getCorrectAction()` in `engine/strategy.ts` calls `classifyHand()` and performs the lookup.

**Why separate data from engine:** The table can be audited against a reference chart independently of the lookup function. Changes to lookup logic don't touch the table; corrections to table cells don't touch lookup logic.

**Action type:**

```typescript
// data/basicStrategy.ts
export type Action = 'H' | 'S' | 'D' | 'P';
// H = Hit, S = Stand, D = Double (else Hit if not available), P = Split
```

**Lookup key conventions:**
- Hard totals: numeric total (5–21)
- Soft totals: numeric total (13–21, representing A+2 through A+9 and A+8/A+9)
- Pairs: `'2'` through `'A'` (the rank of the paired card)
- Dealer upcard: numeric value (2–10 for 2–10, 11 for Ace)

### Anti-Patterns to Avoid

- **Storing hand total as an integer in state:** Breaks ace value correction; impossible to derive `isSoft` correctly; always store the card array and recompute.
- **Single `hand` variable instead of `hands[]`:** Forces full model refactor when split arrives; use `hands[0]` from day one.
- **Re-deriving hand type in multiple places:** Feedback, chart, and stats each re-implementing classification logic will diverge; use `classifyHand()` everywhere.
- **Checking natural blackjack implicitly:** Must be an explicit FSM step immediately after dealing — do not rely on action button guards to prevent acting on a natural.
- **Copying strategy table from a generic chart:** H17 and S17 differ in 5-10 cells; always source from a ruleset-specific generator.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Array shuffle | Custom shuffle algorithm | Fisher-Yates (inline, 5 lines) | Custom "randomize" approaches produce biased distributions; Fisher-Yates is proven unbiased |
| Strategy table computation | Runtime EV calculation | Static typed lookup table | Basic strategy is pre-computed and deterministic; runtime computation adds complexity with zero benefit |
| Test runner | Custom test harness | Vitest 4 | Vitest integrates with Vite config, supports TypeScript natively, provides expect + coverage with zero config |

**Key insight:** The engine layer is pure TypeScript functions with no external library dependencies at runtime. The only "don't hand-roll" entries are testing infrastructure (Vitest) and the shuffle algorithm. Everything else is bespoke game logic that must be custom-built — but built correctly per the patterns above.

---

## Common Pitfalls

### Pitfall 1: Ace Counting — Hard/Soft Total Confusion

**What goes wrong:** Ace value flip (11 → 1 when busting) is implemented by tracking a mutable total integer. When bust prevention requires flipping an ace, the card index is lost.

**Why it happens:** Developers track a single total integer rather than the card array. When a new card pushes total > 21, there is no way to retroactively correct an ace value.

**How to avoid:** Always store `cards: Card[]`. Compute total via `calculateTotal()` that sums aces as 11 first, then reduces by 10 per ace while total > 21. Never store total as mutable state — recompute from cards array.

**Warning signs:**
- A+7 shows as Hard 18 instead of Soft 18
- A+A+9 shows as 21 with `isSoft: false` (should be `isSoft: true`)
- Doubling on soft 13 classified as hard 13 decision

### Pitfall 2: Strategy Table Ruleset Mismatch

**What goes wrong:** Table reflects H17 rules instead of S17, or lacks DAS adjustments. Up to 10 cells are silently wrong.

**Why it happens:** Copying a "basic strategy chart" from the first search result without verifying the exact ruleset combination.

**How to avoid:** Use only the verified table in the Code Examples section below. It is sourced from blackjack-strategy.co for exactly 6-deck, S17, DAS, no surrender. Cross-checked against the blackjackinfo.com strategy engine.

**Warning signs:**
- Soft 19 (A+8) vs dealer 6 shows D instead of S (H17 error)
- Hard 11 vs Ace shows D instead of H (wrong deck count)

### Pitfall 3: Split Hand State Machine Incomplete

**What goes wrong:** Splitting aces — which receive only one card and cannot be re-split or hit — crashes or allows illegal actions. Active hand index doesn't advance after standing.

**Why it happens:** Game state modeled as a single `hand` variable; split bolted on as a patch.

**How to avoid:** Use `hands: Hand[]` + `activeHandIndex` from line 1. Mark split ace hands with `splitAce: true` flag. On `stand`, increment `activeHandIndex`; when `activeHandIndex >= hands.length`, transition to `dealer_turn`.

**Warning signs:**
- App allows hitting after splitting aces
- Standing on first split hand doesn't advance to second hand
- Re-splitting aces is permitted

### Pitfall 4: Natural Blackjack Not Checked Before Player Acts

**What goes wrong:** Player can Hit/Stand/Double on an opening A+10 hand. Or dealer BJ isn't checked when dealer shows A or 10-value, allowing illegal player actions against a dealer BJ.

**Why it happens:** Deal logic and action-gating logic are written separately and don't share a "is this a natural?" check.

**How to avoid:** FSM enforces: deal → check player BJ → if BJ, go to `resolving` immediately (never enter `player_turn`). If no player BJ, check dealer upcard: if A or 10-value, check hole card for dealer BJ before offering player actions.

**Required tests:**
- Player A+K, dealer 5 → no actions offered, resolve as player BJ win
- Dealer A+K, player 9+8 → no player actions offered, resolve as dealer BJ win
- Both A+K → push, no player actions
- No naturals → enter player_turn normally

### Pitfall 5: Drill Mode Presenting Naturals as Decisions

**What goes wrong:** Drill mode deals A+10 as a hand and waits for player action — training wrong behavior (in real play, naturals auto-resolve).

**How to avoid:** Drill mode hand generation loop: deal hand; if `isNatural(playerCards)`, deal again. Verify over 100 generated drill hands that zero naturals appear.

---

## Code Examples

### Verified Strategy Table (6-Deck, S17, DAS, No Surrender)

Source: blackjack-strategy.co — 6 decks, pays 3-to-2, dealer stands on soft 17, DAS allowed.

Dealer upcards encoded as `2–9` = pip value, `10` = ten-value cards (10/J/Q/K), `11` = Ace.

```typescript
// data/basicStrategy.ts
export type Action = 'H' | 'S' | 'D' | 'P';

// Index: dealer upcard (2,3,4,5,6,7,8,9,10,11=Ace)
type DealerRow = Record<number, Action>;

// Hard totals: player total → dealer upcard → action
export const hardTotals: Record<number, DealerRow> = {
  // 5,6,7,8 all hit regardless
  5:  { 2:'H', 3:'H', 4:'H', 5:'H', 6:'H', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  6:  { 2:'H', 3:'H', 4:'H', 5:'H', 6:'H', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  7:  { 2:'H', 3:'H', 4:'H', 5:'H', 6:'H', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  8:  { 2:'H', 3:'H', 4:'H', 5:'H', 6:'H', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  // 9: double vs 3-6, hit otherwise
  9:  { 2:'H', 3:'D', 4:'D', 5:'D', 6:'D', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  // 10: double vs 2-9, hit vs 10/A
  10: { 2:'D', 3:'D', 4:'D', 5:'D', 6:'D', 7:'D', 8:'D', 9:'D', 10:'H', 11:'H' },
  // 11: double vs 2-10, hit vs A (S17 rule — differs from H17)
  11: { 2:'D', 3:'D', 4:'D', 5:'D', 6:'D', 7:'D', 8:'D', 9:'D', 10:'D', 11:'H' },
  // 12: stand vs 4-6, hit otherwise
  12: { 2:'H', 3:'H', 4:'S', 5:'S', 6:'S', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  // 13-16: stand vs 2-6, hit otherwise
  13: { 2:'S', 3:'S', 4:'S', 5:'S', 6:'S', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  14: { 2:'S', 3:'S', 4:'S', 5:'S', 6:'S', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  15: { 2:'S', 3:'S', 4:'S', 5:'S', 6:'S', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  16: { 2:'S', 3:'S', 4:'S', 5:'S', 6:'S', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  // 17+: always stand
  17: { 2:'S', 3:'S', 4:'S', 5:'S', 6:'S', 7:'S', 8:'S', 9:'S', 10:'S', 11:'S' },
  18: { 2:'S', 3:'S', 4:'S', 5:'S', 6:'S', 7:'S', 8:'S', 9:'S', 10:'S', 11:'S' },
  19: { 2:'S', 3:'S', 4:'S', 5:'S', 6:'S', 7:'S', 8:'S', 9:'S', 10:'S', 11:'S' },
  20: { 2:'S', 3:'S', 4:'S', 5:'S', 6:'S', 7:'S', 8:'S', 9:'S', 10:'S', 11:'S' },
  21: { 2:'S', 3:'S', 4:'S', 5:'S', 6:'S', 7:'S', 8:'S', 9:'S', 10:'S', 11:'S' },
};

// Soft totals: player total (A+x gives total) → dealer upcard → action
// A,2=13; A,3=14; A,4=15; A,5=16; A,6=17; A,7=18; A,8=19; A,9=20
export const softTotals: Record<number, DealerRow> = {
  // A,2 and A,3: double vs 5-6, hit otherwise
  13: { 2:'H', 3:'H', 4:'H', 5:'D', 6:'D', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  14: { 2:'H', 3:'H', 4:'H', 5:'D', 6:'D', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  // A,4 and A,5: double vs 4-6, hit otherwise
  15: { 2:'H', 3:'H', 4:'D', 5:'D', 6:'D', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  16: { 2:'H', 3:'H', 4:'D', 5:'D', 6:'D', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  // A,6: double vs 3-6, hit otherwise
  17: { 2:'H', 3:'D', 4:'D', 5:'D', 6:'D', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  // A,7: double vs 2-6, stand vs 7-8, hit vs 9/10/A
  18: { 2:'S', 3:'D', 4:'D', 5:'D', 6:'D', 7:'S', 8:'S', 9:'H', 10:'H', 11:'H' },
  // A,8 and A,9: always stand
  19: { 2:'S', 3:'S', 4:'S', 5:'S', 6:'S', 7:'S', 8:'S', 9:'S', 10:'S', 11:'S' },
  20: { 2:'S', 3:'S', 4:'S', 5:'S', 6:'S', 7:'S', 8:'S', 9:'S', 10:'S', 11:'S' },
};

// Pairs: paired rank → dealer upcard → action
// Rank encoded as pip value: 2-9 = pip, 10 = T/J/Q/K, 11 = A
export const pairs: Record<number, DealerRow> = {
  // 2,2 and 3,3: split vs 2-7, hit otherwise
  2: { 2:'P', 3:'P', 4:'P', 5:'P', 6:'P', 7:'P', 8:'H', 9:'H', 10:'H', 11:'H' },
  3: { 2:'P', 3:'P', 4:'P', 5:'P', 6:'P', 7:'P', 8:'H', 9:'H', 10:'H', 11:'H' },
  // 4,4: split vs 5-6 (DAS), hit otherwise
  4: { 2:'H', 3:'H', 4:'H', 5:'P', 6:'P', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  // 5,5: never split — treat as hard 10 (double vs 2-9, hit vs 10/A)
  5: { 2:'D', 3:'D', 4:'D', 5:'D', 6:'D', 7:'D', 8:'D', 9:'D', 10:'H', 11:'H' },
  // 6,6: split vs 2-6, hit otherwise
  6: { 2:'P', 3:'P', 4:'P', 5:'P', 6:'P', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  // 7,7: split vs 2-7, hit otherwise
  7: { 2:'P', 3:'P', 4:'P', 5:'P', 6:'P', 7:'P', 8:'H', 9:'H', 10:'H', 11:'H' },
  // 8,8: always split
  8: { 2:'P', 3:'P', 4:'P', 5:'P', 6:'P', 7:'P', 8:'P', 9:'P', 10:'P', 11:'P' },
  // 9,9: split vs 2-9 except 7, stand vs 7/10/A
  9: { 2:'P', 3:'P', 4:'P', 5:'P', 6:'P', 7:'S', 8:'P', 9:'P', 10:'S', 11:'S' },
  // 10,10: always stand
  10: { 2:'S', 3:'S', 4:'S', 5:'S', 6:'S', 7:'S', 8:'S', 9:'S', 10:'S', 11:'S' },
  // A,A: always split
  11: { 2:'P', 3:'P', 4:'P', 5:'P', 6:'P', 7:'P', 8:'P', 9:'P', 10:'P', 11:'P' },
};
```

### Strategy Lookup Function

```typescript
// src/engine/strategy.ts
import { Card } from './card';
import { classifyHand } from './hand';
import { hardTotals, softTotals, pairs, Action } from '../data/basicStrategy';

/** Map dealer card rank to numeric lookup key */
function dealerKey(dealerUpcard: Card): number {
  if (dealerUpcard.rank === 'A') return 11;
  if (['J', 'Q', 'K'].includes(dealerUpcard.rank)) return 10;
  return parseInt(dealerUpcard.rank, 10);
}

/** Map paired card rank to numeric lookup key */
function pairKey(rank: string): number {
  if (rank === 'A') return 11;
  if (['J', 'Q', 'K'].includes(rank)) return 10;
  return parseInt(rank, 10);
}

export function getCorrectAction(playerCards: Card[], dealerUpcard: Card): Action {
  const classification = classifyHand(playerCards);
  const dk = dealerKey(dealerUpcard);

  if (classification.type === 'pair') {
    const pk = pairKey(playerCards[0].rank);
    return pairs[pk][dk];
  }

  if (classification.type === 'soft') {
    return softTotals[classification.playerTotal][dk];
  }

  // Hard total — clamp at 17+ (all stand anyway) and 5 and below (all hit)
  const clampedTotal = Math.min(Math.max(classification.playerTotal, 5), 21);
  return hardTotals[clampedTotal][dk];
}
```

### FSM Transition for Natural Check

```typescript
// src/engine/gameState.ts
import { isNatural } from './hand';
import { GameState } from './types';

export function afterDeal(state: GameState): GameState {
  const playerCards = state.playerHands[0].cards;
  const dealerCards = state.dealerHand.cards;

  // Player natural — resolve immediately
  if (isNatural(playerCards)) {
    const dealerAlsoNatural = isNatural(dealerCards);
    return {
      ...state,
      phase: 'resolving',
      dealerHoleCardRevealed: true,
      outcome: dealerAlsoNatural ? 'push' : 'player_blackjack',
    };
  }

  // Dealer may have natural — check hole card if upcard is A or 10-value
  const dealerUpcard = dealerCards[0];
  const dealerUpcardIsAceOr10 =
    dealerUpcard.rank === 'A' || ['10', 'J', 'Q', 'K'].includes(dealerUpcard.rank);

  if (dealerUpcardIsAceOr10 && isNatural(dealerCards)) {
    return {
      ...state,
      phase: 'resolving',
      dealerHoleCardRevealed: true,
      outcome: 'dealer_blackjack',
    };
  }

  // No naturals — proceed to player turn
  return { ...state, phase: 'player_turn' };
}
```

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| `create-react-app` scaffold | `npm create vite@latest -- --template react-ts` | CRA deprecated 2023; Vite 8 is the current standard |
| Jest for Vite projects | Vitest 4 (shares Vite config) | No separate babel config needed; faster cold starts |
| `Math.random()` shuffle custom implementations | Fisher-Yates (proven unbiased, 5 lines) | Eliminates shuffle bias; no library needed |
| Strategy table as a flat string lookup | Typed `Record<number, Record<number, Action>>` | TypeScript catches wrong key types at compile time |

**Deprecated/outdated:**
- Storing hand total as a running integer — replaced by recomputing from card array on every access
- Single `hand` variable for player state — replaced by `hands: Hand[]` + `activeHandIndex`

---

## Open Questions

1. **Action fallback for `D` when double not available**
   - What we know: `D` (Double) is only valid on first two cards. After a hit, double is no longer an available action.
   - What's unclear: Should `getCorrectAction()` return `D` regardless and let the caller decide, or should it accept a `canDouble` parameter and fall back to `H`/`S`?
   - Recommendation: Return `D` as the ideal action; let the caller (game state transition) substitute `H` when double is not available. This keeps the strategy table pure and the caller aware of context. Annotate clearly.

2. **Dealer hole card checking semantics**
   - What we know: In standard Vegas rules, dealer checks for BJ (peeks) when showing A or 10-value before offering insurance or player actions.
   - What's unclear: Drill mode may skip dealer peek entirely since the drill is hand-vs-upcard only.
   - Recommendation: Model peek as a FSM step in full game mode only. Drill mode deals upcard only, with no hole card concept.

3. **Shoe reshuffle threshold**
   - What we know: A 6-deck shoe has 312 cards; typical casino reshuffles at the cut card (~75-80% penetration, around 234 cards dealt).
   - What's unclear: Whether to reshuffle at a fixed threshold or on shoe exhaustion.
   - Recommendation: Reshuffle when fewer than 52 cards remain (one deck's worth). This is safe and simple; real penetration modeling is out of scope for a strategy trainer.

---

## Sources

### Primary (HIGH confidence)
- https://blackjack-strategy.co/blackjack-strategy-chart/blackjack-strategy-card-6-decks-pays-3-to-2-stand-17/ — Complete 6-deck S17 DAS strategy table, verified directly
- https://vitest.dev/guide/ — Vitest 4 official guide, configuration reference
- https://vitest.dev/config/ — Vitest configuration options including `environment: 'node'`
- https://gameprogrammingpatterns.com/state.html — FSM pattern reference for game dev (authoritative)

### Secondary (MEDIUM confidence)
- https://www.21count.com/basic_strategy_js_code — Strategy lookup table data structure and `getBlackjackAction()` pattern
- https://www.blackjackinfo.com/blackjack-basic-strategy-engine/ — Cross-reference source for S17 strategy verification (interactive engine)
- https://hackernoon.com/blackjack-application-with-javascript-2c76db51dea7 — Ace counting implementation patterns in JavaScript
- https://github.com/jll38/blackjack-typescript — TypeScript blackjack project structure reference

### Tertiary (LOW confidence — for validation)
- https://www.blackjackapprenticeship.com/blackjack-strategy-charts/ — Additional cross-reference for strategy table verification
- https://blog.mbitcasino.io/6-deck-blackjack-strategy/ — 6-deck strategy commentary

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — Vitest 4 + TypeScript 6 + Vite 8 are current stable; all verified against official docs
- Architecture patterns: HIGH — Pure engine separation and hands[] model verified across multiple open-source blackjack implementations
- Strategy table: HIGH — Fetched directly from ruleset-specific chart generator (blackjack-strategy.co, 6-deck S17 DAS)
- Pitfalls: MEDIUM — Ace counting and split pitfalls verified from multiple community sources; some from single WebSearch sources

**Research date:** 2026-04-27
**Valid until:** 2026-05-27 (stable domain; strategy rules are not changing)
