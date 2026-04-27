# Architecture Research

**Domain:** Client-side blackjack trainer web app (React, localStorage persistence)
**Researched:** 2026-04-27
**Confidence:** HIGH (patterns verified across multiple open-source blackjack trainers and official docs)

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                         UI Layer                             │
├──────────────┬──────────────┬──────────────┬────────────────┤
│  Game Table  │  Strategy    │  Stats /     │  Mode          │
│  Component   │  Chart       │  Dashboard   │  Selector      │
│  (hands,     │  Component   │  Component   │  (Full Game /  │
│   actions)   │  (highlight) │  (accuracy)  │   Drill)       │
└──────┬───────┴──────┬───────┴──────┬───────┴────────────────┘
       │              │              │
┌──────┴──────────────┴──────────────┴────────────────────────┐
│                      App State Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐   │
│  │  Game State  │  │  Stats State │  │  UI / Mode State │   │
│  │  (FSM)       │  │  (accuracy,  │  │  (active mode,   │   │
│  │              │  │   history)   │  │   view flags)    │   │
│  └──────────────┘  └──────┬───────┘  └──────────────────┘   │
└─────────────────────────────┬───────────────────────────────┘
                              │ persist / hydrate
┌─────────────────────────────┴───────────────────────────────┐
│                      Logic / Engine Layer                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐   │
│  │   Deck /     │  │  Strategy    │  │   Stats          │   │
│  │   Card       │  │  Engine      │  │   Calculator     │   │
│  │   Engine     │  │  (lookup)    │  │   (accuracy,     │   │
│  │              │  │              │  │    weak spots)   │   │
│  └──────────────┘  └──────────────┘  └──────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────┴───────────────────────────────┐
│                      Persistence Layer                        │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                   localStorage                       │    │
│  │   (stats history, session data, mode preference)    │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Communicates With |
|-----------|----------------|-------------------|
| Game Table | Renders player hands, dealer hand, action buttons; dispatches user action events | App State (game state slice), Strategy Engine (for feedback) |
| Strategy Chart | Renders the full strategy lookup grid; highlights the cell matching current hand | App State (current hand), Strategy Engine (lookup key) |
| Stats Dashboard | Renders session accuracy, hand-type breakdown, weak spots | App State (stats state slice) |
| Mode Selector | Switches between Full Game mode and Drill mode | App State (UI/mode state) |
| Deck/Card Engine | Creates and shuffles a 6-deck shoe; deals cards deterministically | Game State (produces cards consumed by FSM) |
| Strategy Engine | Pure lookup: given player hand + dealer upcard → returns correct action + explanation | Game Table (feedback), Strategy Chart (highlight key) |
| Stats Calculator | Computes accuracy per hand type (hard/soft/pairs), identifies weak spots | Stats State (reads + writes), persisted via localStorage |
| localStorage adapter | Serialize/deserialize stats and preferences; custom hook wrapping read/write | Stats State, Mode State |

## Recommended Project Structure

```
src/
├── engine/                  # Pure logic — no React, no DOM
│   ├── card.ts              # Card type, value helpers
│   ├── deck.ts              # Deck creation, shuffle, deal (6-deck shoe)
│   ├── hand.ts              # Hand total calculation (hard/soft), pair detection
│   ├── strategy.ts          # Strategy lookup table + getCorrectAction()
│   ├── gameStateMachine.ts  # FSM: states + transitions for full game
│   └── stats.ts             # Accuracy calculation, weak-spot computation
├── store/                   # App-wide state (React Context or Zustand)
│   ├── gameStore.ts         # Active game state (current hand, phase, etc.)
│   ├── statsStore.ts        # Session + persisted stats
│   └── uiStore.ts           # Active mode, overlay flags
├── hooks/                   # Custom React hooks
│   ├── useLocalStorage.ts   # Generic persisted-state hook
│   ├── useGameActions.ts    # Orchestrates action → FSM → feedback → stats
│   └── useStrategyHighlight.ts  # Derives chart highlight key from hand
├── components/              # UI components (receive data, emit events)
│   ├── GameTable/           # Table, hand display, action buttons
│   ├── StrategyChart/       # Grid visualization, highlight overlay
│   ├── StatsDashboard/      # Accuracy summary, weak-spot list
│   ├── ModeSelector/        # Full Game / Drill toggle
│   └── shared/              # Cards, chips, typography
├── data/
│   └── basicStrategy.ts     # Strategy table as a typed constant (not runtime logic)
├── App.tsx
└── main.tsx
```

### Structure Rationale

- **engine/:** All game logic is pure TypeScript functions with no React dependencies. This makes the logic independently testable and ensures the UI is never entangled with rules computation.
- **store/:** Separating game, stats, and UI state slices keeps concerns isolated. Stats changes don't re-render game components and vice versa.
- **hooks/:** Business orchestration (e.g., "player hits → update FSM → evaluate strategy → record stats") lives here, not in components. Components stay dumb.
- **data/:** The strategy table is a static data artifact. Separating it from the engine that queries it makes the table easy to audit against a reference chart.
- **components/:** Components are pure presentational — they receive derived data and emit intent (e.g., `onAction("hit")`). No direct localStorage access.

## Architectural Patterns

### Pattern 1: Game State as a Finite State Machine (FSM)

**What:** Model the game's progression as explicit states with defined transitions rather than accumulated boolean flags.

**When to use:** Any turn-based game. Without an FSM, you accumulate `isPlayerTurn`, `isDealing`, `isRevealingDealer`, `isGameOver` booleans that become contradictory.

**Trade-offs:** Adds upfront design cost; pays off immediately by eliminating illegal state bugs (e.g., action buttons active while dealer is revealing).

**States for Full Game mode:**
```
IDLE → DEALING → PLAYER_TURN → DEALER_TURN → RESOLVING → IDLE
                      ↓
               PLAYER_BUSTED (→ RESOLVING)
```

**States for Drill mode:**
```
SHOWING_HAND → AWAITING_ACTION → SHOWING_FEEDBACK → SHOWING_HAND
```

**Example:**
```typescript
type GamePhase =
  | 'idle'
  | 'dealing'
  | 'player_turn'
  | 'dealer_turn'
  | 'resolving';

interface GameState {
  phase: GamePhase;
  playerHands: Hand[];
  dealerHand: Hand;
  activeHandIndex: number;
}

function transition(state: GameState, action: PlayerAction): GameState {
  if (state.phase !== 'player_turn') return state; // guard
  // ... apply action, return new state
}
```

### Pattern 2: Pure Strategy Lookup (Data, Not Logic)

**What:** The basic strategy table is a static lookup object keyed by `(handType, playerValue, dealerUpcard)`. `getCorrectAction()` is a pure function with no side effects.

**When to use:** Always — basic strategy is deterministic and pre-computed. Treating it as runtime logic (computing EV on the fly) is unnecessary complexity.

**Trade-offs:** None for this project. The static table is small (~270 cells) and trivially fast.

**Example:**
```typescript
// data/basicStrategy.ts
type Action = 'H' | 'S' | 'D' | 'P'; // Hit, Stand, Double, Split

const hardTotals: Record<number, Record<number, Action>> = {
  //       dealer upcard: 2    3    4    5    6    7    8    9   10    A
  8:  { 2:'H', 3:'H', 4:'H', 5:'H', 6:'H', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  9:  { 2:'H', 3:'D', 4:'D', 5:'D', 6:'D', 7:'H', 8:'H', 9:'H', 10:'H', 11:'H' },
  // ...
};

// engine/strategy.ts
export function getCorrectAction(hand: Hand, dealerUpcard: number): Action {
  const handType = classifyHand(hand); // 'hard' | 'soft' | 'pair'
  return lookup(handType, hand.total, dealerUpcard);
}
```

### Pattern 3: Custom `useLocalStorage` Hook for Persistence

**What:** A generic hook that wraps `useState` with automatic serialization to/from localStorage. Stats and preferences are stored via this hook — components never touch localStorage directly.

**When to use:** Any client-side-only app needing persistence without a backend. Keeps storage concerns out of business logic and components.

**Trade-offs:** localStorage is synchronous and blocks the main thread — acceptable here since writes happen once per hand (not per frame). Data is not encrypted — fine since no sensitive data is stored.

**Example:**
```typescript
function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? (JSON.parse(stored) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue] as const;
}
```

## Data Flow

### Full Game Mode — Player Hits

```
User clicks "Hit" button
    ↓
useGameActions.handleAction('hit')
    ↓
gameStateMachine.transition(currentState, 'hit')  →  new GameState
    ↓
strategy.getCorrectAction(hand, dealerUpcard)      →  correctAction
    ↓
stats.recordDecision(hand, 'hit', correctAction)   →  updated StatsState
    ↓
useLocalStorage write (stats persisted)
    ↓
React re-render: GameTable (new card), StrategyChart (highlight), StatsDashboard (updated accuracy)
```

### Drill Mode — Hand Evaluation

```
Engine deals random hand + dealer upcard
    ↓
StrategyChart receives (playerHand, dealerUpcard) → highlights correct cell
    ↓
User clicks action
    ↓
strategy.getCorrectAction() compares → correct / incorrect
    ↓
Feedback shown (color, explanation text)
    ↓
stats.recordDecision() → useLocalStorage write
    ↓
Next hand dealt (loop)
```

### State Management

```
App State (Context / Zustand)
    │
    ├── gameStore   ←→ useGameActions hook  ←→ engine/ (pure functions)
    ├── statsStore  ←→ useLocalStorage hook ←→ localStorage
    └── uiStore     ←→ ModeSelector component
    │
    ↓ (subscribe via hooks)
Components receive derived data, emit intent via callbacks
```

### Key Data Flows

1. **Strategy feedback:** Hand state → `getCorrectAction()` → feedback text + chart highlight key → both rendered simultaneously so user sees visual + textual explanation together.
2. **Stats persistence:** Every `recordDecision()` call writes to statsStore; `useLocalStorage` effect syncs to localStorage on change. On app load, localStorage hydrates statsStore before first render.
3. **Mode switch:** uiStore.mode changes; both GameTable and StatsDashboard re-render for the active mode. Engine state is reset on mode switch to avoid stale hand carry-over.

## Scaling Considerations

This is a client-side only app — there is no server to scale. The relevant scaling dimension is feature complexity, not user load.

| Scale | Architecture Adjustments |
|-------|--------------------------|
| MVP (drill mode only) | Single game store slice, no FSM needed — just "show hand, evaluate action, next hand" |
| v1 (both modes) | FSM for Full Game mode; separate Drill mode flow; two localStorage keys |
| v2 (multi-rule variants) | Strategy table becomes parameterized; rule config passed to `getCorrectAction()` |
| v3 (backend sync) | Replace `useLocalStorage` hook with a `useStatsSync` hook; API layer drops in without changing engine or components |

### Scaling Priorities

1. **First complexity cliff:** Adding Full Game mode on top of Drill mode. Full Game introduces the dealer reveal sequence, bust resolution, and the FSM. Build Drill mode first, add FSM as a second step.
2. **Second complexity cliff:** Split hands. Splits require tracking multiple active player hands, an `activeHandIndex`, and applying strategy per hand independently. Isolate this as a distinct feature — the FSM handles it cleanly, raw boolean flags would not.

## Anti-Patterns

### Anti-Pattern 1: Game Logic in Components

**What people do:** Put card dealing, hand evaluation, and strategy lookup directly inside React components (`onClick` handlers, `useEffect` chains).

**Why it's wrong:** Logic becomes impossible to test without rendering. Hand calculation mixed with display logic. Any UI refactor risks breaking game rules. Several real open-source blackjack projects suffer from this — the logic is buried in component files and cannot be changed safely.

**Do this instead:** Keep all game logic in `engine/` as pure TypeScript functions. Components only call hooks; hooks call engine functions. Components never import from `engine/` directly.

### Anti-Pattern 2: Boolean Flag Soup for Game Phase

**What people do:** Use `isDealing`, `isPlayerTurn`, `isDealerRevealing`, `isGameOver` as separate boolean state fields.

**Why it's wrong:** These flags can contradict each other (e.g., `isPlayerTurn: true` and `isGameOver: true` simultaneously). Guarding every action button requires checking multiple flags. Adding a new phase requires touching every guard.

**Do this instead:** A single `phase: GamePhase` discriminated union makes impossible states unrepresentable. One check — `phase === 'player_turn'` — is sufficient to gate player actions.

### Anti-Pattern 3: Storing Derived Data in localStorage

**What people do:** Persist computed values like "accuracy percentage" or "worst hand" alongside raw history.

**Why it's wrong:** If the computation logic changes, stored derived values become stale and wrong. Recomputing on load is cheap given the small data size.

**Do this instead:** Persist only raw event log (hand type, player action, correct action, timestamp). Compute all display values (accuracy %, weak spots) fresh from the raw log on every render or on load. The `stats.ts` engine module owns this computation.

### Anti-Pattern 4: Direct localStorage Access in Components

**What people do:** Call `localStorage.getItem` / `localStorage.setItem` directly inside component render or event handlers.

**Why it's wrong:** Scattered access points make it impossible to change the storage key or serialization format without hunting through components. SSR / testing breaks because localStorage is unavailable.

**Do this instead:** All localStorage access goes through the `useLocalStorage` hook. One place to change serialization, one place to mock in tests.

## Integration Points

### External Services

None — this is a fully client-side app with no external service dependencies. No card API, no auth, no analytics (v1).

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| engine/ ↔ store/ | Hooks call engine pure functions; store holds results | Engine never imports from store — one-way dependency |
| store/ ↔ components/ | Components receive data as props or via hooks; emit callbacks | No component reads directly from store — goes through a hook |
| statsStore ↔ localStorage | `useLocalStorage` hook as the only bridge | Hydration happens at hook initialization (lazy useState) |
| GameTable ↔ StrategyChart | Both receive the same derived hand key from parent/hook | Chart highlight is derived state, not separate event — stays in sync automatically |

## Sources

- Open-source reference: [graemeerickson/blackjack_strategy](https://github.com/graemeerickson/blackjack_strategy) — front-end JS only, localStorage, oddsTable lookup (HIGH confidence — direct code inspection)
- Architecture pattern: [iamvanja/react-blackjack](https://github.com/iamvanja/react-blackjack) — ES6 classes for game logic, React as view layer (HIGH confidence — direct code inspection)
- State pattern for games: [Game Programming Patterns — State](https://gameprogrammingpatterns.com/state.html) — authoritative reference for FSM in game dev (HIGH confidence)
- localStorage in React: [Josh W. Comeau — Persisting React State in localStorage](https://www.joshwcomeau.com/react/persisting-react-state-in-localstorage/) — community standard pattern (MEDIUM confidence — widely cited)
- Live trainer reference: [basicstrategy.app](https://basicstrategy.app/) — real-world example of drill mode + strategy chart component architecture (MEDIUM confidence — UI observation)

---
*Architecture research for: Blackjack Trainer (client-side web app)*
*Researched: 2026-04-27*
