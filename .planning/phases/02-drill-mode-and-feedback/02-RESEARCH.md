# Phase 2: Drill Mode and Feedback - Research

**Researched:** 2026-04-27
**Domain:** React UI layer — Zustand state, Tailwind CSS, drill loop, feedback display, strategy chart, mode toggle
**Confidence:** HIGH

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| MODE-01 | User can play in drill mode — see hand + dealer upcard, pick action, get feedback, next hand immediately | Drill FSM pattern: SHOWING_HAND → AWAITING_ACTION → SHOWING_FEEDBACK → SHOWING_HAND; gameState engine's dealHand/afterDeal/getCorrectAction already support this loop |
| MODE-03 | User can switch between drill mode and full game mode at any time | uiStore.mode toggle; reset game state on switch to avoid stale hand carry-over |
| FEED-01 | User receives immediate correct/incorrect feedback after every decision | Compare playerAction to getCorrectAction(); store result in drillStore.lastFeedback; render FeedbackBanner component |
| FEED-02 | When incorrect, user sees what the correct move was (e.g. "Correct move: Hit") | Action label map: H→"Hit", S→"Stand", D→"Double", P→"Split"; show when isCorrect === false |
| FEED-03 | User sees an explanation of why the correct move is optimal for that specific hand | Static explanations lookup keyed by (handType, playerTotal, dealerKey); ~270 entries; one-time content |
| FEED-04 | User sees a basic strategy chart with the current hand's cell highlighted after each decision | StrategyChart renders full hard/soft/pairs grid as HTML table; highlight key derived from classifyHand() + dealerKey |
</phase_requirements>

---

## Summary

Phase 2 is the first UI phase. It builds entirely on top of the tested Phase 1 engine: `getCorrectAction`, `classifyHand`, `calculateTotal`, `dealHand`, `afterDeal`, and `GameState` are all already correct and ready to use. The job here is to wire a React UI to that engine via Zustand state, add Tailwind CSS for styling, implement the drill loop, and build three new UI components: FeedbackBanner, StrategyChart, and ModeToggle.

The App.tsx is currently a Vite default placeholder — it gets replaced in full. Zustand and Tailwind are not yet installed; installing them is the first task of this phase. The drill mode loop is deliberately simpler than the full game FSM: deal a hand, filter out naturals (auto-advance), show hand + dealer upcard, accept one action, show feedback + chart highlight, deal next hand. No dealer reveal, no bust sequence, no win/loss resolution — that is Phase 3.

The most complex deliverable in this phase is the StrategyChart component, which must render the full hard-total, soft-total, and pair sub-tables as a visual grid and highlight the correct cell for the current hand. The highlight is derived from the same `classifyHand()` call that drives feedback, so it stays in sync automatically. The explanation text (FEED-03) is a static lookup of ~270 entries; it is content work, not engineering, and must be scoped accordingly.

**Primary recommendation:** Install Zustand + Tailwind first, replace App.tsx with the drill shell, build FeedbackBanner and ModeToggle as simple stateless components, then tackle StrategyChart as a dedicated task because it is the most complex piece.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Zustand | 5.x | Global state for drill/game/UI | Already decided in project research; 3KB, hooks-native, no boilerplate |
| Tailwind CSS | 4.1.x | Utility-first styling | Already decided; single Vite plugin, no config file |
| @tailwindcss/vite | 4.1.x | Vite integration for Tailwind v4 | Required by Tailwind v4 — replaces PostCSS config |
| React 19 | already installed | UI framework | Already in project |
| TypeScript 6 | already installed | Type safety | Already in project |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| usehooks-ts | 3.x | `useLocalStorage` hook | Stats persistence (Phase 4) — NOT needed in Phase 2 |
| Vitest + RTL | already installed (Vitest) | Component testing | RTL not yet installed; add only if component tests are written this phase |

### Not Needed This Phase

| Skip | Reason |
|------|--------|
| Recharts | Stats visualization deferred to Phase 4 |
| @testing-library/react | Phase 2 is primarily UI wiring; engine is already tested; add in Phase 4 when stats need testing |
| React Router | No routing needed — conditional rendering handles drill/game mode |

**Installation (new packages only):**
```bash
npm install zustand
npm install -D tailwindcss @tailwindcss/vite
```

**vite.config.ts update:**
```typescript
// Source: https://tailwindcss.com/docs/installation
import { defineConfig } from 'vitest/config'  // keep vitest/config per Phase 1 decision
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: { /* existing vitest config */ }
})
```

**src/index.css — replace all content with:**
```css
@import "tailwindcss";
```

WARNING: The current index.css contains CSS custom properties (design tokens). These must be preserved or moved into a Tailwind theme layer after the `@import "tailwindcss";` line.

---

## Architecture Patterns

### Recommended Project Structure (Phase 2 additions)

```
src/
├── engine/                  # EXISTING — do not modify
│   ├── card.ts
│   ├── deck.ts
│   ├── hand.ts
│   ├── strategy.ts
│   └── gameState.ts
├── data/                    # EXISTING — do not modify
│   └── basicStrategy.ts
├── store/                   # NEW this phase
│   ├── drillStore.ts        # Drill mode state: current hand, feedback, drill phase
│   └── uiStore.ts           # Mode toggle: 'drill' | 'game'
├── hooks/                   # NEW this phase
│   └── useDrillActions.ts   # Orchestrates: deal → evaluate → feedback → next
├── components/              # NEW this phase
│   ├── DrillTable/
│   │   ├── DrillTable.tsx       # Player/dealer hand display + action buttons
│   │   └── DrillTable.module.css  # (optional, Tailwind preferred)
│   ├── FeedbackBanner/
│   │   └── FeedbackBanner.tsx   # Correct/incorrect + correct move + explanation
│   ├── StrategyChart/
│   │   └── StrategyChart.tsx    # Full hard/soft/pair grid with highlight overlay
│   └── ModeToggle/
│       └── ModeToggle.tsx       # Drill / Full Game toggle button
├── data/
│   └── explanations.ts      # NEW: static lookup of ~270 explanation strings
├── App.tsx                  # REPLACE: drill shell using drillStore + uiStore
└── main.tsx                 # Unchanged
```

### Pattern 1: Drill Store with Explicit Phase Enum

**What:** A Zustand store models the drill loop as a typed phase, not boolean flags.

**When to use:** Always for drill mode — prevents the action buttons from being clickable during the feedback display window.

```typescript
// src/store/drillStore.ts
// Source: Zustand v5 official README (https://github.com/pmndrs/zustand)
import { create } from 'zustand'
import type { Hand, GameState } from '../engine/gameState'
import type { Action } from '../engine/strategy'

type DrillPhase = 'dealing' | 'awaiting_action' | 'showing_feedback'

interface LastFeedback {
  isCorrect: boolean
  correctAction: Action
  playerAction: PlayerAction
  explanation: string
}

interface DrillStore {
  drillPhase: DrillPhase
  gameState: GameState | null
  lastFeedback: LastFeedback | null
  handsPlayed: number
  correctCount: number
  // Actions
  dealNext: () => void
  submitAction: (action: PlayerAction) => void
}

export const useDrillStore = create<DrillStore>()((set, get) => ({
  drillPhase: 'dealing',
  gameState: null,
  lastFeedback: null,
  handsPlayed: 0,
  correctCount: 0,
  dealNext: () => { /* see useDrillActions hook */ },
  submitAction: () => { /* see useDrillActions hook */ },
}))
```

**Key rule:** `drillPhase` gates action button availability. Buttons are enabled ONLY in `'awaiting_action'` phase.

### Pattern 2: useDrillActions Hook Orchestrating Engine Calls

**What:** A custom hook that calls the pure engine functions in sequence and updates the store. Components never call engine functions directly.

```typescript
// src/hooks/useDrillActions.ts
import { dealHand, afterDeal, createInitialState } from '../engine/gameState'
import { getCorrectAction } from '../engine/strategy'
import { getExplanation } from '../data/explanations'
import { useDrillStore } from '../store/drillStore'

export function useDrillActions() {
  const store = useDrillStore()

  function dealNext() {
    // Loop until we get a non-natural hand (naturals have no decision)
    let state = store.gameState ?? createInitialState()
    let dealt = afterDeal(dealHand(state))
    // Skip naturals — they resolve immediately with no player choice
    while (dealt.phase === 'resolving') {
      dealt = afterDeal(dealHand(dealt))
    }
    useDrillStore.setState({
      gameState: dealt,
      drillPhase: 'awaiting_action',
      lastFeedback: null,
    })
  }

  function submitAction(playerAction: PlayerAction) {
    const gs = useDrillStore.getState().gameState
    if (!gs || useDrillStore.getState().drillPhase !== 'awaiting_action') return

    const activeHand = gs.playerHands[0]
    const dealerUpcard = gs.dealerHand.cards[0]
    const correctAction = getCorrectAction(activeHand.cards, dealerUpcard)

    // Resolve double-unavailable: getCorrectAction may return 'D'
    // In drill mode, double IS always available on the first 2 cards.
    // If player doesn't have 2 cards (shouldn't happen in drill), substitute H.
    const resolvedCorrect = correctAction

    const isCorrect = playerAction === resolvedCorrect ||
      // If correct is 'D' and player hits, it's wrong in drill mode (double is always available)
      false

    const explanation = getExplanation(activeHand.cards, dealerUpcard)

    useDrillStore.setState((s) => ({
      drillPhase: 'showing_feedback',
      lastFeedback: { isCorrect, correctAction: resolvedCorrect, playerAction, explanation },
      handsPlayed: s.handsPlayed + 1,
      correctCount: s.correctCount + (isCorrect ? 1 : 0),
    }))
  }

  return { dealNext, submitAction }
}
```

**Critical:** `getCorrectAction` returns `'D'` regardless of double availability. In drill mode, the active hand always has exactly 2 cards, so double is always available — no substitution needed. Document this explicitly to prevent future confusion.

### Pattern 3: Strategy Chart as HTML Table with Highlight Overlay

**What:** The StrategyChart renders three sub-tables (hard totals, soft totals, pairs) as HTML `<table>` elements with Tailwind utility classes. The currently active cell is highlighted via a conditional Tailwind class.

**When to use:** Any time the full strategy grid must be visible with highlighting. This is the canonical approach used in real-world trainers (basicstrategy.app, blackjackinfo.com).

**Highlight key derivation:**

```typescript
// src/hooks/useStrategyHighlight.ts
import { classifyHand } from '../engine/hand'
import type { Card } from '../engine/card'

export interface HighlightKey {
  tableType: 'hard' | 'soft' | 'pair'
  playerKey: number   // row: playerTotal for hard/soft, pairRankValue for pair
  dealerKey: number   // column: 2-10, 11=Ace
}

export function getHighlightKey(playerCards: Card[], dealerUpcard: Card): HighlightKey {
  const classification = classifyHand(playerCards)
  const dk = dealerUpcard.rank === 'A' ? 11
    : ['J','Q','K'].includes(dealerUpcard.rank) ? 10
    : parseInt(dealerUpcard.rank, 10)

  if (classification.type === 'pair') {
    const rank = playerCards[0].rank
    const pk = rank === 'A' ? 11 : ['J','Q','K'].includes(rank) ? 10 : parseInt(rank, 10)
    return { tableType: 'pair', playerKey: pk, dealerKey: dk }
  }

  return {
    tableType: classification.type as 'hard' | 'soft',
    playerKey: classification.playerTotal,
    dealerKey: dk,
  }
}
```

**StrategyChart cell rendering pattern:**

```typescript
// For each cell in the table, apply highlight class conditionally
const isHighlighted =
  highlight &&
  highlight.tableType === currentTableType &&
  highlight.playerKey === rowKey &&
  highlight.dealerKey === colKey

<td
  key={colKey}
  className={`
    text-center text-xs font-mono px-1 py-0.5 border border-gray-200
    ${action === 'H' ? 'bg-red-100' : ''}
    ${action === 'S' ? 'bg-green-100' : ''}
    ${action === 'D' ? 'bg-yellow-100' : ''}
    ${action === 'P' ? 'bg-blue-100' : ''}
    ${isHighlighted ? 'ring-2 ring-black ring-inset font-bold' : ''}
  `}
>
  {action}
</td>
```

**Color convention for strategy cells (standard in the industry):**
- H (Hit) → red background
- S (Stand) → green background
- D (Double) → yellow/orange background
- P (Split) → blue/purple background

### Pattern 4: UI Store for Mode Toggle

```typescript
// src/store/uiStore.ts
import { create } from 'zustand'

type AppMode = 'drill' | 'game'

interface UIStore {
  mode: AppMode
  setMode: (mode: AppMode) => void
}

export const useUIStore = create<UIStore>()((set) => ({
  mode: 'drill',
  setMode: (mode) => set({ mode }),
}))
```

**Mode switching rule:** When mode changes, reset the game state (call `createInitialState()`) to prevent a stale hand from carrying over into the new mode.

### Pattern 5: Explanation Lookup Table

**What:** A static TypeScript object keyed by `(handType, playerKey, dealerKey)` returning a string explanation.

**Scale:** ~35 hard total rows × 10 dealer keys = 350 entries, but many share the same explanation text. Unique explanations needed: approximately 50-80 distinct reasoning patterns. Use a helper that constructs the explanation programmatically from a smaller set of templates.

**Approach: template-driven, not cell-per-cell:**

```typescript
// src/data/explanations.ts
import { classifyHand } from '../engine/hand'
import { getCorrectAction } from '../engine/strategy'
import type { Card } from '../engine/card'

// Template approach: generate explanation from hand context
export function getExplanation(playerCards: Card[], dealerUpcard: Card): string {
  const classification = classifyHand(playerCards)
  const action = getCorrectAction(playerCards, dealerUpcard)
  const dealerVal = dealerUpcard.rank === 'A' ? 'Ace'
    : ['J','Q','K'].includes(dealerUpcard.rank) ? '10'
    : dealerUpcard.rank

  // Dispatch to pattern-specific explanation builders
  if (classification.type === 'pair') return pairExplanation(playerCards, dealerUpcard, action)
  if (classification.type === 'soft') return softExplanation(classification.playerTotal, dealerVal, action)
  return hardExplanation(classification.playerTotal, dealerVal, action)
}
```

This keeps the content manageable: write ~20-30 template functions instead of 270 strings. Each function receives hand context and generates a targeted one-sentence explanation. This is still content work but manageable within a single task.

### Anti-Patterns to Avoid

- **Calling engine functions directly in components:** Components must call `useDrillActions` hooks, never import from `engine/` directly. Otherwise logic leaks into the view layer and cannot be tested in isolation.
- **Storing derived data (like `accuracyPct`) in the store:** Store `handsPlayed` and `correctCount` as raw integers; derive `accuracyPct = correctCount / handsPlayed` in the component. Raw counts are the only source of truth.
- **Re-deriving hand classification in multiple places:** `classifyHand()` from `engine/hand.ts` must be the single source called by both `useDrillActions` (for feedback) and `getHighlightKey` (for chart). Never inline classification logic.
- **Showing action buttons during `showing_feedback` phase:** Gate all four action buttons with `drillPhase === 'awaiting_action'`. The "Next Hand" button appears only in `showing_feedback`.
- **Presenting naturals as drill hands:** The deal loop in `useDrillActions.dealNext()` must skip hands where `afterDeal` transitions to `'resolving'` (i.e., naturals). Test this explicitly.
- **Replacing index.css wholesale:** The existing index.css has Vite default styles and custom properties. When adding `@import "tailwindcss";` at the top, preserve the existing CSS custom properties beneath it or audit what is still needed.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Global state | Manual React Context + useReducer | Zustand 5 | Already decided; boilerplate cost not worth it at this scale |
| Utility styling | Custom CSS classes for every element | Tailwind CSS v4 | Already decided; faster, consistent |
| Strategy classification | Inline hand-type logic in components | `classifyHand()` from engine/hand.ts | Already built, tested, canonical |
| Correct action lookup | Any new lookup implementation | `getCorrectAction()` from engine/strategy.ts | Already built, 17 tests, S17-specific |
| Card dealing | New dealing logic | `dealHand()` + `afterDeal()` from engine/gameState.ts | Already built, 37 tests |
| Hand total display | New total calculation | `calculateTotal()` from engine/hand.ts | Already built, 7 ace edge cases covered |

**Key insight:** Phase 1 built and tested the entire logic layer. Phase 2 is a UI wiring job — every game logic problem is already solved. Do not add new game logic; only add React components, Zustand stores, and the explanation content.

---

## Common Pitfalls

### Pitfall 1: Dealing Naturals as Drill Hands

**What goes wrong:** Player is shown a hand where `afterDeal` has already resolved (natural blackjack), so there are no valid actions. The action buttons appear but `getAvailableActions()` returns `[]`. The UI freezes or shows an empty action panel.

**Why it happens:** The deal loop doesn't check `afterDeal(dealHand(state)).phase === 'resolving'` before presenting the hand.

**How to avoid:** In `useDrillActions.dealNext()`, loop while `dealt.phase === 'resolving'` — deal again until a non-natural hand is produced. Test by seeding a shoe with a known natural and verifying the loop skips it.

**Warning signs:** Action buttons never render, or the drill gets stuck after dealing.

### Pitfall 2: Index.css Tailwind Import Breaking Existing Styles

**What goes wrong:** `@import "tailwindcss";` added to index.css without preserving existing design tokens. All CSS custom properties (colors, spacing) are wiped. The existing Vite default styles disappear.

**Why it happens:** Index.css currently has `:root` variables and complex styles; blindly replacing with `@import "tailwindcss"` nukes them.

**How to avoid:** Place `@import "tailwindcss";` at the top of index.css and keep all existing CSS beneath it — or audit and remove obsolete Vite-default styles if they are being replaced by Tailwind utilities. Since App.tsx is being fully replaced, the Vite default styles are safe to remove.

**Warning signs:** All colors/fonts/layout wrong after Tailwind install.

### Pitfall 3: vite.config.ts Import Conflicts (vitest/config vs vite)

**What goes wrong:** Adding `tailwindcss` plugin to `defineConfig` imported from `vite` (not `vitest/config`) causes TypeScript error TS2769 — the `test` field is not recognized.

**Why it happens:** Phase 1 established the pattern of importing `defineConfig` from `vitest/config`, not `vite`. Adding a new Vite plugin is easy to do in the wrong import context.

**How to avoid:** Always update `vite.config.ts` by importing from `vitest/config` (the Phase 1 decision). Both Tailwind and Vitest config coexist in the same `defineConfig` call this way.

**Warning signs:** `npm run build` fails with TS2769; `test` field underlined in IDE.

### Pitfall 4: Double Action in Drill Mode

**What goes wrong:** `getCorrectAction` returns `'D'` (Double). In drill mode, the player's hand always has exactly 2 cards and double is always available — but the action buttons may not include "Double" if the UI accidentally disables it (e.g., by checking `hand.cards.length !== 2` on a stale hand reference).

**Why it happens:** The drill store or component reads `hand.cards.length` from a different source than the current game state.

**How to avoid:** Always derive available actions from `getAvailableActions(currentGameState)`. The engine already handles this correctly. In drill mode, the initial hand always has exactly 2 cards, so double will always be available unless the hand was a split result — which can't happen in drill mode.

### Pitfall 5: Strategy Chart Column/Row Key Mismatch

**What goes wrong:** The highlight key uses player total as the row key, but the strategy table object in `basicStrategy.ts` uses total as the key for hard totals. For pairs, the table is keyed by the pair card's numeric value (Ace=11, face=10, pip=pip). Getting this wrong means the chart highlights the wrong cell.

**Why it happens:** The pair table uses card rank value as key, not the pair total. `5,5` has a pair key of 5 (not 10, which is the hard total).

**How to avoid:** Reference `strategy.ts` for the `pairKey()` function pattern — it maps rank to numeric key the same way the pair table is indexed. `getHighlightKey()` must use the same mapping.

**Warning signs:** Pairs always highlight the wrong row, or A-A highlights row 11 instead of the Aces row.

### Pitfall 6: Feedback Shown Before Hand Is Fully Dealt

**What goes wrong:** State update batching causes `drillPhase` to flip to `'showing_feedback'` before the component re-renders with the new hand state. The player sees the feedback for the last hand while the new hand renders.

**Why it happens:** `dealNext()` sets `drillPhase: 'dealing'` and then immediately `'awaiting_action'` without a render boundary.

**How to avoid:** Transition through `'dealing'` state explicitly between `'showing_feedback'` and `'awaiting_action'`. A single Zustand `setState` call to `'dealing'` followed by a synchronous `setState` to `'awaiting_action'` will batch in React 19 — but setting them in sequence within the same function is fine because React batches automatic updates. The dealing transition can be omitted entirely since there is no animation in Phase 2; move directly from feedback to awaiting_action in `dealNext()`.

---

## Code Examples

### Zustand Store Creation (v5 TypeScript pattern)

```typescript
// Source: https://github.com/pmndrs/zustand (official README)
import { create } from 'zustand'

interface BearState {
  bears: number
  increase: (by: number) => void
}

const useBearStore = create<BearState>()((set) => ({
  bears: 0,
  increase: (by) => set((state) => ({ bears: state.bears + by })),
}))
```

Note the double-parenthesis syntax: `create<State>()((set) => ...)` — this is the v5 TypeScript currying pattern. Without the outer `()`, TypeScript cannot infer the generic correctly.

### Action Label Map

```typescript
// src/components/FeedbackBanner/FeedbackBanner.tsx
const ACTION_LABELS: Record<string, string> = {
  H: 'Hit',
  S: 'Stand',
  D: 'Double',
  P: 'Split',
}
```

### Drill Phase Gating in Component

```typescript
// Disable action buttons unless in awaiting_action phase
const { drillPhase } = useDrillStore()
const actionsDisabled = drillPhase !== 'awaiting_action'

<button disabled={actionsDisabled} onClick={() => submitAction('hit')}>Hit</button>
<button disabled={actionsDisabled} onClick={() => submitAction('stand')}>Stand</button>
```

### Natural Skip Loop

```typescript
// In useDrillActions.dealNext()
import { dealHand, afterDeal } from '../engine/gameState'

let state = /* current or initial game state */
let dealt = afterDeal(dealHand(state))
// Skip naturals — they have no player decision
while (dealt.phase === 'resolving') {
  dealt = afterDeal(dealHand(dealt))
}
// dealt.phase === 'player_turn' guaranteed here
```

### Tailwind vite.config.ts Integration

```typescript
// vite.config.ts — combining existing vitest/config import with tailwindcss plugin
// Source: tailwindcss.com/docs/installation + Phase 1 key decision
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    globals: true,
    environment: 'node',
  },
})
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `create(...)` Zustand | `create<State>()((set) => ...)` | Zustand v4/v5 | TypeScript currying required for type inference |
| PostCSS + tailwind.config.js | `@tailwindcss/vite` plugin | Tailwind v4 (2025) | Zero config file; single CSS import |
| CRA + JSX transform | Vite + `@vitejs/plugin-react` | 2022-2023 | Already established in Phase 1 |

**Deprecated/outdated for this project:**
- `@tailwindcss/postcss`: PostCSS-based Tailwind — use `@tailwindcss/vite` instead for Vite projects.
- `tailwind.config.js`: Not needed in v4 unless you need design token customization beyond CSS variables.

---

## Open Questions

1. **Explanation content scope: template-generated vs static strings**
   - What we know: ~270 strategy cells exist; unique reasoning patterns number ~20-40
   - What's unclear: Whether template-generated explanations will be specific enough per hand (e.g., "Hard 16 vs 10: Stand" vs "Hard 16 vs 10: Hit is also common but Stand has marginally better EV with S17")
   - Recommendation: Use template functions for 95% of cells; write static override strings for the ~10 "counterintuitive" cells (16 vs 10, 12 vs 2/3, A7 vs 9, etc.) that need extra precision.

2. **FeedbackBanner: auto-advance vs manual "Next Hand" button**
   - What we know: Competitors use both approaches. Auto-advance (1.5-2s timer) feels fast; manual button feels controlled.
   - What's unclear: Which feels better for learning retention.
   - Recommendation: Use a manual "Next Hand" button in Phase 2. Keeps complexity zero (no timers, no useEffect cleanup). Auto-advance can be added as an option in a later phase.

3. **Strategy chart: all three sub-tables visible simultaneously or tabbed?**
   - What we know: The full chart is large (17 hard + 8 soft + 10 pairs rows × 10 columns). Fitting all three on screen simultaneously requires a compact layout.
   - What's unclear: Whether mobile viewport requires tabs or scrolling.
   - Recommendation: Render all three tables stacked vertically with compact Tailwind sizing (`text-xs`, `p-0.5`). No tabs needed for desktop. Mobile is not a constraint for Phase 2 per project scope (web-first, mobile browsers as secondary).

---

## Sources

### Primary (HIGH confidence)
- Phase 1 engine files (inspected directly): `src/engine/gameState.ts`, `src/engine/strategy.ts`, `src/engine/hand.ts`, `src/data/basicStrategy.ts` — API signatures confirmed
- `https://github.com/pmndrs/zustand` — Zustand v5 `create<State>()()` TypeScript pattern confirmed via WebFetch
- `https://tailwindcss.com/docs/installation` — Tailwind v4 Vite plugin install steps confirmed via WebFetch
- `package.json` — confirmed Zustand and Tailwind NOT yet installed; Vitest 4.1.5 and React 19.2.5 already present

### Secondary (MEDIUM confidence)
- `https://zustand.docs.pmnd.rs/` — Zustand v5 docs (404 on specific paths; pattern confirmed via GitHub README)
- Project ARCHITECTURE.md — store slice patterns, data flow, component boundaries (established in pre-project research)
- Project FEATURES.md — drill mode loop, feedback requirements, explanation differentiator value

### Tertiary (LOW confidence)
- WebSearch: React CSS transition patterns — confirms CSS transitions (not animation library) are the right approach for feedback; not specifically verified against official React 19 docs
- WebSearch: blackjack trainer drill mode patterns — confirms natural filtering and "Next Hand" button pattern; source is competitor analysis, not official docs

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — Zustand/Tailwind install commands verified; engine APIs inspected directly in source code
- Architecture: HIGH — store slices, hook orchestration, and component breakdown follow patterns established in project research and verified against Phase 1 implementation
- Drill loop: HIGH — engine functions `dealHand`, `afterDeal`, `getAvailableActions`, `getCorrectAction` all exist and are tested; drill loop is straightforward wiring
- Strategy chart rendering: MEDIUM — HTML table with conditional Tailwind classes is a well-established pattern; the specific highlight key derivation is verified against `basicStrategy.ts` key structure
- Explanation content: MEDIUM — template approach is recommended but the specific explanation quality is content work that cannot be pre-verified technically
- Pitfalls: HIGH — vite.config.ts issue, index.css issue, and natural filtering requirement all confirmed from Phase 1 summaries and direct code inspection

**Research date:** 2026-04-27
**Valid until:** 2026-05-27 (stable stack, 30-day window)
