---
phase: 03-full-game-mode
plan: 02
subsystem: ui, components
tags: [react, zustand, tailwind, game-mode, blackjack-ui]

# Dependency graph
requires:
  - phase: 03-full-game-mode
    plan: 01
    provides: useGameStore (gamePhase/gameState/feedbackHistory/lastFeedback), useGameActions (dealNext/submitAction), GameModePhase, GameFeedback

provides:
  - DealerArea: hole-card '?' render until dealerHoleCardRevealed; total only shown when revealed
  - PlayerArea: all player hands with active-hand blue border; split-hand labels; splitAce annotation
  - ActionButtons: Hit/Stand/Double/Split wired to submitAction; gated by getAvailableActions + gamePhase; null during idle/outcome/natural
  - OutcomeBanner: per-hand outcome rows with green/yellow/red color coding; Next Hand button
  - GameFeedbackBanner: reads useGameStore.lastFeedback (NOT useDrillStore); visible during player_turn/dealer_reveal/dealer_play/outcome
  - GameTable: top-level compositor; dealNext on mount (idle guard); mount-ready for App.tsx in 03-03

affects: [03-03-app-wiring]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "All GameTable components read from useGameStore exclusively — zero useDrillStore references"
    - "DealerArea: hole card index >= 1 treated as face-down when !dealerHoleCardRevealed; no Card type change"
    - "PlayerArea: border-2 border-blue-500 on active hand during player_turn only"
    - "ActionButtons: returns null during idle/outcome/natural; renders disabled during dealer_reveal/dealer_play"
    - "OutcomeBanner: outcomeLabel map + outcomeColorClass function for color dispatch"
    - "GameFeedbackBanner: structural copy of FeedbackBanner but reads useGameStore; no Next Hand button"
    - "GameTable: idle guard on useEffect prevents re-deal on re-mount when game already started"

key-files:
  created:
    - src/components/GameTable/DealerArea.tsx
    - src/components/GameTable/PlayerArea.tsx
    - src/components/GameTable/ActionButtons.tsx
    - src/components/GameTable/OutcomeBanner.tsx
    - src/components/GameTable/GameFeedbackBanner.tsx
    - src/components/GameTable/GameTable.tsx
  modified: []

key-decisions:
  - "ActionButtons returns null during idle/outcome/natural; renders disabled during dealer_reveal/dealer_play — layout preserved without flicker"
  - "GameFeedbackBanner has no Next Hand button — OutcomeBanner owns that responsibility (single responsibility)"
  - "GameTable useEffect guard checks gamePhase === 'idle' before calling dealNext — safe for future mode-toggle re-mounts in 03-03"
  - "DealerArea: unused gamePhase destructure removed (TS6133) — Rule 1 auto-fix during Task 1 build"

# Metrics
duration: 4min
completed: 2026-04-29
---

# Phase 3 Plan 02: GameTable UI Layer Summary

**Six GameTable components composing DealerArea, PlayerArea, ActionButtons, GameFeedbackBanner, and OutcomeBanner — all driven by useGameStore, zero useDrillStore coupling, 97 tests green**

## Performance

- **Duration:** 4 min
- **Started:** 2026-04-29T10:06:49Z
- **Completed:** 2026-04-29T10:10:00Z
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments

- Built DealerArea rendering dealer hand with hole-card '?' placeholder until `dealerHoleCardRevealed`; total displayed only post-reveal
- Built PlayerArea rendering all player split hands with `border-2 border-blue-500` on the active hand during `player_turn`; handles single/multi-hand titles and splitAce annotation
- Built ActionButtons wiring Hit/Stand/Double/Split to `submitAction`; null during `idle/outcome/natural`; disabled during `dealer_reveal/dealer_play`; gated by `getAvailableActions`
- Built OutcomeBanner with per-hand color-coded rows (green=win/BJ, yellow=push, red=loss/bust) and Next Hand button calling `dealNext`
- Built GameFeedbackBanner as a structural copy of FeedbackBanner reading from `useGameStore.lastFeedback`; visible during `player_turn/dealer_reveal/dealer_play/outcome`; no Next Hand button
- Composed GameTable as the top-level mount point with idle guard on `useEffect` — ready for App.tsx wiring in 03-03

## gamePhase Render Map

| gamePhase | DealerArea | PlayerArea | ActionButtons | GameFeedbackBanner | OutcomeBanner |
|-----------|-----------|-----------|--------------|-------------------|---------------|
| `idle` | null | null | null | null | null |
| `player_turn` | cards + '?' | active hand highlighted | enabled (gated) | if lastFeedback | null |
| `dealer_reveal` | cards + '?' flipping | all hands | disabled | persists | null |
| `dealer_play` | cards revealed + total | all hands | disabled | persists | null |
| `outcome` | cards + total | all hands | null | persists | shown |
| `natural` | cards + total | all hands | null | null | shown |

## Task Commits

1. **Task 1: Build DealerArea, PlayerArea, and ActionButtons** - `8fe3926` (feat)
2. **Task 2: Build OutcomeBanner and GameFeedbackBanner** - `c87e86e` (feat)
3. **Task 3: Compose GameTable top-level layout** - `4188d95` (feat)

## Files Created

- `src/components/GameTable/DealerArea.tsx` — Dealer hand with conditional hole-card reveal
- `src/components/GameTable/PlayerArea.tsx` — All player hands with active-hand indicator
- `src/components/GameTable/ActionButtons.tsx` — Action button row with phase-gating
- `src/components/GameTable/OutcomeBanner.tsx` — Per-hand outcome display + Next Hand
- `src/components/GameTable/GameFeedbackBanner.tsx` — Strategy feedback reading gameStore
- `src/components/GameTable/GameTable.tsx` — Top-level compositor

## Phase 2 Components Unchanged

- `src/components/FeedbackBanner/FeedbackBanner.tsx` — NOT modified (still reads useDrillStore on line 2)
- `src/components/DrillTable/DrillTable.tsx` — NOT modified
- `src/components/StrategyChart/StrategyChart.tsx` — NOT modified
- `src/components/ModeToggle/ModeToggle.tsx` — NOT modified

## Decisions Made

- ActionButtons returns null during `idle/outcome/natural` but renders disabled buttons during `dealer_reveal/dealer_play` to preserve layout without visual pop
- GameFeedbackBanner intentionally has no Next Hand button — OutcomeBanner owns that responsibility (single responsibility principle)
- GameTable useEffect checks `gamePhase === 'idle'` before calling `dealNext` — safe guard for future mode-toggle re-mounts (03-03 will handle full routing)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Unused variable TS6133 in DealerArea**
- **Found during:** Task 1 verification (`npm run build`)
- **Issue:** `gamePhase` was destructured from `useGameStore()` in DealerArea.tsx but never used — TS6133 error
- **Fix:** Removed `gamePhase` from destructure; only `gameState` needed in DealerArea
- **Files modified:** `src/components/GameTable/DealerArea.tsx`
- **Verification:** `npm run build` zero errors after fix
- **Committed in:** `8fe3926` (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - TypeScript unused variable)
**Impact on plan:** Trivial — one-line removal, no behavior change.

## Issues Encountered

None beyond the TypeScript unused variable noted above.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- 03-03 (App wiring) can import `<GameTable />` from `src/components/GameTable/GameTable.tsx`
- StrategyChart highlight in game mode: read `useGameStore().lastFeedback` and call `getHighlightKey(...)` in App.tsx
- ModeToggle gameStore reset: when switching to drill mode, reset gameStore to `{ gamePhase: 'idle', gameState: null, feedbackHistory: [], lastFeedback: null }`
- All 97 vitest tests green; build clean; zero useDrillStore references in GameTable/

---
*Phase: 03-full-game-mode*
*Completed: 2026-04-29*

## Self-Check: PASSED

All 6 created files verified present. All 3 task commits verified in git log (8fe3926, c87e86e, 4188d95). 97 tests passing. Zero TypeScript build errors. Zero useDrillStore references in src/components/GameTable/.
