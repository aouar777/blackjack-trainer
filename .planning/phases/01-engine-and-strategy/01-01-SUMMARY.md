---
phase: 01-engine-and-strategy
plan: 01
subsystem: engine
tags: [vite, typescript, vitest, blackjack, card-engine, react]

# Dependency graph
requires: []
provides:
  - Card/Suit/Rank types with cardValue function (src/engine/card.ts)
  - 6-deck shoe creation with Fisher-Yates shuffle and immutable deal function (src/engine/deck.ts)
  - Hand total computation with correct soft/hard ace handling (src/engine/hand.ts)
  - Hand classification (pair/soft/hard) and natural blackjack detection (src/engine/hand.ts)
  - Vitest test suite with 34 passing tests across 3 test files
  - Vite + React TypeScript project scaffold with build pipeline
affects: [02-game-state-fsm, 03-strategy-lookup, 04-drill-mode, 05-full-game-mode, all-ui-phases]

# Tech tracking
tech-stack:
  added: [vite@8, typescript@6, react@19, vitest@4, "@vitejs/plugin-react"]
  patterns:
    - Card as immutable value object (no computed values on card, functions receive card)
    - calculateTotal as pure computed function (never store running total as mutable state)
    - Single source of truth for hand classification via classifyHand()
    - Immutable shoe operations (dealCard returns new array, never mutates)
    - Fisher-Yates shuffle for unbiased card distribution

key-files:
  created:
    - src/engine/card.ts
    - src/engine/deck.ts
    - src/engine/hand.ts
    - src/engine/__tests__/card.test.ts
    - src/engine/__tests__/deck.test.ts
    - src/engine/__tests__/hand.test.ts
    - vite.config.ts
    - package.json
    - tsconfig.json
    - tsconfig.app.json
    - tsconfig.node.json
    - .gitignore
  modified: []

key-decisions:
  - "Import from vitest/config (not vite) to get test field in defineConfig type — required for verbatimModuleSyntax TS strict mode"
  - "Use import type for Card in deck.ts and hand.ts — TypeScript verbatimModuleSyntax requires type-only imports for types"
  - "Scaffolded in temp directory and copied files due to Vite refusing to scaffold into non-empty directory"
  - "softAces variable tracks aces currently counted as 11, enabling correct isSoft derivation without double-counting"

patterns-established:
  - "Pattern 1 (Card): Immutable value object — suit+rank only, cardValue() computes value externally"
  - "Pattern 2 (Hand): calculateTotal() pure function — sum aces as 11, reduce while >21 and softAces>0"
  - "Pattern 3 (Classification): classifyHand() single source — pair if 2 cards same rank, soft if isSoft, hard otherwise"
  - "Pattern 4 (Natural): isNatural() explicit check — 2 cards, one ace, one 10-value"
  - "Pattern 5 (Deck): createShoe() returns shuffled copy, dealCard() returns immutable remainingShoe"

requirements-completed: [ENG-01, ENG-03, ENG-05]

# Metrics
duration: 6min
completed: 2026-04-27
---

# Phase 01, Plan 01: Engine Foundation Summary

**Vite+React+TypeScript scaffold with pure engine modules: Card types, 6-deck Fisher-Yates shoe, and soft-ace-aware hand computation — 34 tests, 0 failures**

## Performance

- **Duration:** 6 min
- **Started:** 2026-04-27T15:34:32Z
- **Completed:** 2026-04-27T15:40:42Z
- **Tasks:** 2
- **Files modified:** 12 created, 0 modified

## Accomplishments

- Vite 8 + React 19 + TypeScript 6 project scaffolded with Vitest 4 configured for node environment
- card.ts exports Suit/Rank/Card types and cardValue — ace=11, face=10, pip=pip
- deck.ts creates shuffled 6-deck shoe (312 cards) with Fisher-Yates; dealCard is fully immutable
- hand.ts implements calculateTotal with correct soft ace reduction, classifyHand (pair/soft/hard), and isNatural
- 34 unit tests pass covering all 7 ace edge cases, hand classification, shoe distribution, and natural detection

## Task Commits

Each task was committed atomically:

1. **Task 1: Scaffold Vite project and configure Vitest** - `da603fb` (chore)
2. **Task 2: Implement card types, deck/shoe logic, and hand computation with tests** - `e46b16f` (feat)

## Files Created/Modified

- `src/engine/card.ts` - Suit/Rank/Card types, cardValue function, SUITS/RANKS arrays
- `src/engine/deck.ts` - createShoe (Fisher-Yates shuffle), dealCard (immutable, throws on empty shoe)
- `src/engine/hand.ts` - calculateTotal, classifyHand, isNatural
- `src/engine/__tests__/card.test.ts` - 8 tests for cardValue across all ranks
- `src/engine/__tests__/deck.test.ts` - 6 tests for shoe size, rank distribution, shuffle randomness, deal immutability
- `src/engine/__tests__/hand.test.ts` - 20 tests for all ace edge cases, hand classification, natural detection
- `vite.config.ts` - Vitest config (environment: node, globals: true), imports from vitest/config
- `package.json` - Added test/test:watch scripts, renamed to blackjack-trainer
- `tsconfig.node.json` - Added vitest/globals to types array
- `.gitignore` - Excludes node_modules, dist, env files

## Decisions Made

- **Import from `vitest/config` not `vite`:** The `/// <reference types="vitest" />` directive combined with TypeScript's `verbatimModuleSyntax` didn't merge types correctly during `tsc -b`. Importing `defineConfig` from `vitest/config` directly provides the augmented type with `test` field, making the build pass cleanly.
- **`import type` for Card in engine files:** TypeScript's `verbatimModuleSyntax` (set in tsconfig) requires type-only imports to use `import type` syntax. This was auto-fixed during Task 2 when the build failed.
- **Scaffold via temp directory:** `npm create vite` cancels silently when the target directory has existing files (like `.planning/`). Scaffolded into `/tmp/blackjack-scaffold` and copied files to preserve the `.planning/` directory.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed TypeScript verbatimModuleSyntax import errors in deck.ts and hand.ts**
- **Found during:** Task 2 (build verification after implementing engine modules)
- **Issue:** `import { Card } from './card'` failed with TS1484 — "Card is a type and must be imported using a type-only import when verbatimModuleSyntax is enabled"
- **Fix:** Changed to `import type { Card } from './card'` in both deck.ts and hand.ts
- **Files modified:** src/engine/deck.ts, src/engine/hand.ts
- **Verification:** `npm run build` passes with 0 errors; `npx vitest run` still passes all 34 tests
- **Committed in:** e46b16f (Task 2 commit)

**2. [Rule 3 - Blocking] Used vitest/config import instead of /// reference directive for vite.config.ts**
- **Found during:** Task 1 (build verification after configuring Vitest)
- **Issue:** `/// <reference types="vitest" />` + `defineConfig` from vite didn't merge test field into UserConfig during `tsc -b`, causing TS2769 error
- **Fix:** Changed import to `import { defineConfig } from 'vitest/config'` which provides the properly augmented type
- **Files modified:** vite.config.ts
- **Verification:** `npm run build` passes cleanly
- **Committed in:** da603fb (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (both Rule 3 - blocking TypeScript issues)
**Impact on plan:** Both fixes were necessary for `npm run build` to pass. No scope creep — purely correctness fixes for TypeScript strict mode.

## Issues Encountered

- Vite's create-vite CLI silently cancels with "Operation cancelled" when target directory has existing files. Resolved by scaffolding to temp directory and copying. This is documented behavior — no flags bypass it non-interactively.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Engine foundation is complete: Card types, 6-deck shoe, hand computation, and classification are all tested and correct
- Ready for Phase 1 Plan 02: game state FSM and strategy lookup table
- All 7 ace edge cases verified — no ace counting bugs will propagate to higher layers
- The `hands: Hand[]` + `activeHandIndex` pattern is the recommended next step (Plan 02: gameState.ts)

---
*Phase: 01-engine-and-strategy*
*Completed: 2026-04-27*
