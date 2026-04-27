# Project Research Summary

**Project:** Blackjack Basic Strategy Trainer
**Domain:** Client-side single-player web app (educational game)
**Researched:** 2026-04-27
**Confidence:** HIGH (stack), MEDIUM (features, pitfalls), HIGH (architecture)

## Executive Summary

This is a fully client-side React SPA with no backend dependency. The product is an educational blackjack trainer that teaches basic strategy through immediate feedback, a visual strategy chart, and persistent performance tracking all stored in localStorage. Experts building this type of app separate the game engine (pure TypeScript functions) cleanly from the React UI layer, and model game progression as a finite state machine to eliminate impossible state bugs. The core value proposition is a tight feedback loop: deal a hand, get the player decision, immediately show whether it was correct and why, then repeat at speed. Both a drill mode (rapid hand-by-hand quizzes) and a full game mode (complete casino simulation) are expected by users and must be present at launch.

The recommended stack is Vite 8 + React 19 + TypeScript 6 + Zustand 5 + Tailwind CSS 4. This combination gives zero-config tooling, type-safe game logic, minimal state boilerplate, and utility-first styling with no backend or router required. Competitor analysis confirms ten features are table stakes for launch; three features (chart highlighting the current hand, explanation of why a move is correct, and per-hand weak-spot tracking) are clear differentiators that competitors only partially implement and users consistently praise.

The primary risks are implementation-level, not architectural: incorrect ace counting (hard vs. soft total confusion), a strategy lookup table sourced from the wrong ruleset, and an incomplete split-hand state machine. All three are solved by front-loading the core game logic engine with unit tests before building any UI. Build the engine first, test it exhaustively, then wire the UI to it. Reversing this order is the root cause of most quality problems observed in real-world blackjack trainer apps.

---

## Key Findings

### Recommended Stack

The React team explicitly recommends Vite for client-side-only SPAs over Next.js (no SSR needed) and the deprecated Create React App. Zustand 5 is the correct state management choice because game state (deck, hand, phase, stats) is highly interconnected. Tailwind CSS v4 installs as a single Vite plugin with no config file. Vitest 4 shares Vite config so test setup is zero-overhead. All packages ship their own types; no @types packages are needed.

**Core technologies:**
- React 19 + TypeScript 6 via Vite 8: SPA scaffolding in one command, sub-50ms HMR, strict types for game logic enums and hand types
- Zustand 5: ~3KB global store for interconnected game/stats/UI state slices; persist middleware handles localStorage sync
- Tailwind CSS 4.1: single Vite plugin, no config file; text-shadow and mask utilities useful for card and chart UI
- Vitest 4 + Testing Library 16: native Vite integration, React 19 compatible; used to test engine logic before any UI is built
- Recharts 2: SVG-based charting for accuracy-over-time and weak-spot visualizations (add after MVP is validated, not before)

What not to use: React Router (3-view app needs only conditional rendering), Axios (no HTTP calls), Redux (massive overkill), localStorage directly in components (use Zustand persist or useLocalStorage hook).

### Expected Features

**Must have at launch (table stakes):**
- Card dealing and visible hand with correct soft/hard total display
- Hit / Stand / Double / Split buttons with contextual enable/disable
- Basic strategy lookup (6-deck, S17, DAS: hard totals + soft totals + pairs)
- Immediate correct/incorrect feedback plus what the correct move was
- Session accuracy percentage (hands played, % correct)
- Strategy chart reference accessible during play
- Drill mode (hand-by-hand quiz, no playing out)
- Full game mode (dealer reveal, outcome, next hand)
- Mode switching between drill and full game

**Should have (differentiators):**
- Strategy chart highlighting the cell for the current hand: bridges chart knowledge and in-game recognition; competitors do not do this
- Explanation of why the correct move is correct: full per-hand reasoning; competitors only show the correct label
- Persistent stats across sessions via localStorage: most web trainers reset on page refresh

**Defer to v1.x (after launch validation):**
- Weak spots breakdown by hand category (hard / soft / pairs)
- Most-missed specific hands flagging (per-cell mistake counts)

**Defer to v2+ or cut:**
- Custom rule configurations: multiplies strategy complexity, low value for target audience
- Card counting trainer: different skill, different UX, high risk of shipping poorly
- Betting simulation: shifts focus from accuracy to bankroll variance, undermines educational goal

### Architecture Approach

The architecture separates into four clean layers: a pure TypeScript engine layer (engine/) with zero React dependencies for all game logic; a Zustand state layer (store/) with three isolated slices (game, stats, UI); a custom hooks layer that orchestrates engine calls and state updates so components stay dumb; and a localStorage persistence layer accessed only through a single useLocalStorage hook. Game progression is modeled as a finite state machine with explicit phase transitions (idle, dealing, player_turn, dealer_turn, resolving) rather than accumulated boolean flags. The strategy table lives in data/basicStrategy.ts as a typed static constant. A single classifyHand() function is the canonical source of truth for hand type, shared by feedback text, chart highlighting, and stat recording.

**Major components:**
1. engine/: pure TypeScript for deck/card, hand totals, strategy lookup, FSM transitions, stats computation. Independently testable with no React.
2. store/: three Zustand slices: gameStore (active hand, phase), statsStore (accuracy, history, persisted), uiStore (active mode, overlays)
3. GameTable component: renders player/dealer hands and action buttons; dispatches intent via callbacks, never touches engine directly
4. StrategyChart component: renders full strategy grid; receives highlight key derived from current hand via useStrategyHighlight hook
5. StatsDashboard component: renders session accuracy and weak-spot breakdown; reads from statsStore only
6. hooks/: useGameActions orchestrates action to FSM to feedback to stats in one place; useLocalStorage is the only bridge to localStorage

### Critical Pitfalls

1. Incorrect ace counting (hard vs. soft total confusion): store hands as arrays of card objects; compute totals via a function that sums aces as 1 then adds 10 once if the total stays at or under 21. Never store total as mutable state; always recompute. Required unit tests: A+7=soft18, A+7+5=hard13, A+A+9=11.

2. Strategy table sourced from the wrong ruleset: the 6-deck S17 DAS chart differs from H17 charts in 5-10 cells. Source the table specifically from wizardofodds.com for exactly 6-deck + S17 + DAS + no surrender. Cross-check against blackjackinfo.com. Annotate non-obvious cells with their source.

3. Split hand state machine incomplete: model player state as hands: Hand[] with activeHandIndex: number from day one, never a single hand variable. Split aces get a splitAce boolean flag enforcing no-hit and no-re-split. Build and test this before any split UI exists.

4. Natural blackjack not checked before player acts: after dealing, check whether player has BJ (resolve immediately) and whether dealer shows A or 10-value (check hole card for BJ before offering player actions). The FSM makes this an explicit sequential flow, not implicit.

5. Strategy feedback and classification drift: a single classifyHand() function must be the only source of hand type classification. Feedback text, chart highlight cell, and stat bucket all call this one function. Never re-derive hand type independently in multiple places.

---

## Implications for Roadmap

Based on combined research, the correct build order is: engine first, strategy table second, drill mode third, strategy chart highlighting fourth, full game mode fifth, and stats persistence sixth. Each phase builds directly on the previous phase verified outputs.

### Phase 1: Core Game Engine

**Rationale:** All pitfalls with HIGH recovery cost are engine-level (ace counting, split state machine, natural blackjack detection). Building and testing the engine before any UI means bugs are caught when they are cheapest to fix, before anything depends on them.

**Delivers:** Verified, tested pure TypeScript functions for deck creation, card dealing, hand total computation (hard/soft), hand classification, natural detection, split state modeling using hands: Hand[] plus activeHandIndex, and FSM transitions for both game modes.

**Addresses:** Foundational game state that all table-stakes features depend on.

**Avoids:** Ace counting bug (Pitfall 1), split state machine incompleteness (Pitfall 3), natural blackjack omission (Pitfall 4).

### Phase 2: Strategy Lookup Table

**Rationale:** The strategy table is a pure data artifact with no UI dependency. It must be verified against the correct ruleset before any feedback UI is wired to it; sourcing it after the UI exists tempts copying from the wrong chart.

**Delivers:** Typed basicStrategy.ts constant covering all hard totals, soft totals, and pairs for 6-deck S17 DAS; getCorrectAction() function; and the canonical classifyHand() function. Cross-checked against wizardofodds.com and blackjackinfo.com.

**Avoids:** Strategy table ruleset mismatch (Pitfall 2), classification drift (Pitfall 5).

### Phase 3: Drill Mode and Core Feedback UI

**Rationale:** Drill mode is the lowest-complexity game loop (deal, evaluate, feedback, next hand) and delivers the clearest standalone value. Building it before full game mode validates the core feedback loop without introducing dealer reveal, bust resolution, or full FSM complexity. Fastest path to something usable.

**Delivers:** Functional drill trainer: deal hands, player picks action, immediate correct/incorrect feedback with correct move displayed, session accuracy counter, mode selector toggle. All P1 table-stakes features except full game simulation.

**Addresses:** Drill mode, immediate feedback, correct move display, session accuracy %, strategy chart reference (static rendering, no highlight yet).

**Avoids:** Drill presenting naturals as decisions. Filter naturals before offering drill hands; test over 100 generated hands to confirm zero naturals appear.

### Phase 4: Strategy Chart with Hand Highlighting

**Rationale:** Chart highlighting is a differentiator with low marginal cost once the chart is rendered and classifyHand() exists. It reuses the same lookup key already computed for feedback with no new data path needed. Building it immediately after drill mode means it ships as part of the core experience.

**Delivers:** Full strategy grid rendered visually; current hand cell highlighted on every hand in both modes; axis labels; contextual text (Player 16 vs Dealer 10: Stand); explanation of why the correct move is correct for all approximately 270 strategy cells (one-time content work, static lookup).

**Addresses:** Strategy chart with hand highlight (key differentiator, P1), explanation of why correct (key differentiator, P1).

### Phase 5: Full Game Mode

**Rationale:** Full game mode adds dealer reveal sequence, bust resolution, win/loss/push outcomes, and the extended FSM. It is more complex than drill mode but layers cleanly onto the proven engine and strategy foundations from prior phases.

**Delivers:** Complete casino simulation: initial deal, contextual action availability (split aces get exactly one card, double only on first two non-ace-split cards), dealer plays out to soft 17+, outcome resolution (BJ pays 3:2, push on ties), feedback on every player decision, 1-2 second result display before next hand.

**Avoids:** Dealer S17 enforcement error, split aces restriction violations, BJ resolution after player acts, animation blocking user input.

### Phase 6: Stats Persistence and Weak Spots

**Rationale:** Stats persistence and weak-spot breakdown require meaningful hand data to test against. Building them after the game loop is validated means real data exists. The localStorage schema must be versioned before this phase ships to any user.

**Delivers:** Stats persisted across sessions via localStorage; accuracy breakdown by hard totals, soft totals, and pairs; most-missed hands flagging with 20-hand minimum threshold per category before surfacing; localStorage schema version key; graceful corruption recovery using try/catch with fallback to defaults.

**Addresses:** Persistent stats (P2), weak spots by hand category (P2), most-missed hands (P2).

**Avoids:** Storing derived values in localStorage (store raw counts, compute display values on load), schema corruption (version field plus migration on load), false weak-spot signal from small samples.

---

### Phase Ordering Rationale

Engine-first ordering is dictated by pitfall recovery costs: ace counting and split state machine bugs discovered post-UI require touching every component that renders hand state. Discovered pre-UI they are isolated engine fixes.

Strategy table before feedback UI prevents the temptation to source the table from the wrong ruleset to match an already-wired UI.

Drill mode before full game mode because drill has no FSM complexity and validates the core feedback loop cleanly. Full game mode adds complexity on top of proven foundations.

Chart highlighting immediately after drill mode because it reuses classifyHand() with zero new data paths. Low cost, high user value, ships as part of the core experience.

Stats persistence last because it needs real hand data to be meaningful and must include schema versioning before any user touches it.

### Research Flags

Phases with standard patterns (skip /gsd:research-phase):
- Phase 1 (Engine): standard TypeScript; FSM is well-documented in Game Programming Patterns; test-first approach is straightforward
- Phase 2 (Strategy Table): data sourcing task; wizardofodds.com and blackjackinfo.com are the canonical sources
- Phase 3 (Drill Mode): standard React + Zustand pattern; no novel integration
- Phase 6 (Stats): localStorage patterns are well-documented; schema versioning is a known pattern

Phases that may benefit from targeted research during planning:
- Phase 4 (Strategy Chart): the visual strategy grid with a highlight overlay is the most complex UI component; review how existing open-source trainers render this before building to avoid reinventing cell-coordinate mapping
- Phase 5 (Full Game Mode): dealer reveal animation sequencing and disabling action buttons during animation need careful design; CSS animation plus interaction blocking pattern worth a focused look before implementation

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All versions verified against official docs and npm registry. React team explicit recommendation for this exact app type. |
| Features | MEDIUM | Based on competitor analysis of 3 apps and community feedback. No primary user interviews. Core table-stakes set is unambiguous; differentiator value inferred from review sentiment. |
| Architecture | HIGH | Patterns verified across multiple open-source blackjack trainers and Game Programming Patterns reference. FSM and pure engine separation well-established for this domain. |
| Pitfalls | MEDIUM | Game logic pitfalls verified from community bug reports and open-source code inspection. Some findings from single WebSearch sources only. |

**Overall confidence:** HIGH for technical and architectural decisions; MEDIUM for feature prioritization beyond obvious table stakes.

### Gaps to Address

- Explanation content (~270 cells): writing the why explanation for each strategy cell is content work, not engineering. Scope it as a discrete deliverable within Phase 4 with a realistic time estimate separate from the technical work.
- Animation approach: research identified that buttons must be disabled during animations and results need 1-2 second dwell time. The specific approach is not specified. Decide during Phase 5 planning; CSS transitions are likely sufficient without a library.
- Recharts timing: research recommends skipping Recharts in MVP. Phase 6 stats dashboard should start with plain CSS bars and upgrade to Recharts only if the data warrants it.

---

## Sources

### Primary (HIGH confidence)
- https://vite.dev/guide/ - Vite v8 confirmed, Node requirements, react-ts template
- https://react.dev/learn/start-a-new-react-project - React team official Vite recommendation
- https://react.dev/blog/2024/12/05/react-19 - React 19 stable release
- https://zustand.docs.pmnd.rs/reference/migrations/migrating-to-v5 - Zustand v5 stable
- https://tailwindcss.com/blog/tailwindcss-v4 - Tailwind v4 Vite plugin
- https://tailwindcss.com/blog/tailwindcss-v4-1 - v4.1 features
- https://gameprogrammingpatterns.com/state.html - FSM pattern for game dev (authoritative)
- https://github.com/graemeerickson/blackjack_strategy - open-source reference, direct code inspection
- https://github.com/iamvanja/react-blackjack - open-source reference, direct code inspection

### Secondary (MEDIUM confidence)
- https://blackjack-trainer.net/ - competitor feature analysis
- https://www.blackjackinfo.com/blackjackinfo-blackjack-strategy-trainer/ - competitor features and community feedback
- https://www.21count.com/basic_strategy_trainer - competitor feature analysis
- https://wizardofodds.com/games/blackjack/strategy/4-decks/ - ruleset-specific strategy tables
- https://hackernoon.com/blackjack-application-with-javascript-2c76db51dea7 - ace counting implementation patterns
- https://rxdb.info/articles/localstorage.html - localStorage pitfalls
- https://www.joshwcomeau.com/react/persisting-react-state-in-localstorage/ - localStorage in React
- https://basicstrategy.app/ - real-world drill mode and chart component architecture
- https://www.mobileappdaily.com/product-review/blackjack-trainer-app - user reviews and real-world bug reports

---
*Research completed: 2026-04-27*
*Ready for roadmap: yes*