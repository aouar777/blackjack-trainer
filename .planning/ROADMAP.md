# Roadmap: Blackjack Trainer

## Overview

Build a client-side blackjack strategy trainer in four phases: first establish a verified game engine and strategy table (pure TypeScript, no UI), then deliver the complete drill experience with feedback and chart highlighting, then add full game mode, then close with stats persistence and weak-spot tracking. Each phase produces something runnable and verifiable before the next begins.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Engine and Strategy** - Pure TypeScript game engine, deck logic, and verified strategy lookup table — no UI (completed 2026-04-27)
- [x] **Phase 2: Drill Mode and Feedback** - Complete drill trainer with immediate feedback, strategy chart, and hand highlighting (completed 2026-04-27)
- [x] **Phase 3: Full Game Mode** - Casino-style hand play-out with dealer reveal, hit sequence, and win/loss resolution (completed 2026-04-29)
- [ ] **Phase 4: Stats and Weak Spots** - Persistent session stats, accuracy by hand type, and most-missed hand tracking

## Phase Details

### Phase 1: Engine and Strategy
**Goal**: A verified, tested TypeScript foundation that all UI phases can depend on without rework
**Depends on**: Nothing (first phase)
**Requirements**: ENG-01, ENG-02, ENG-03, ENG-04, ENG-05, FEED-05
**Success Criteria** (what must be TRUE):
  1. A 6-deck shoe can be created, shuffled, and dealt from; cards are correctly typed with suit and value
  2. Hand totals compute correctly for hard and soft hands, including multi-ace reduction (A+7=Soft 18, A+7+5=Hard 13, A+A+9=11)
  3. Natural blackjack (ace + 10-value) is detected before any action is offered
  4. The strategy lookup table returns the correct action for every hard total, soft total, and pair combination under 6-deck S17 DAS rules
  5. Split state is modeled as hands[] with activeHandIndex; split aces enforce no-hit and no-re-split
**Plans:** 2/2 plans complete
Plans:
- [x] 01-01-PLAN.md — Project scaffold, card/deck types, hand computation with tests
- [x] 01-02-PLAN.md — Strategy lookup table, game state FSM, split modeling with tests

### Phase 2: Drill Mode and Feedback
**Goal**: Users can drill basic strategy decisions and receive immediate, visual, explained feedback on every hand
**Depends on**: Phase 1
**Requirements**: MODE-01, MODE-03, FEED-01, FEED-02, FEED-03, FEED-04
**Success Criteria** (what must be TRUE):
  1. User sees a dealt hand and dealer upcard, chooses an action, and immediately sees correct or incorrect feedback
  2. When incorrect, user sees what the correct move was (e.g. "Correct move: Double")
  3. User sees an explanation of why the correct move is optimal for that specific hand
  4. User sees a strategy chart with the current hand's cell highlighted after every decision
  5. User can switch between drill mode and full game mode via a toggle
**Plans:** 2/2 plans complete
Plans:
- [x] 02-01-PLAN.md — Install Zustand/Tailwind, create stores and drill loop, build DrillTable + FeedbackBanner + ModeToggle
- [x] 02-02-PLAN.md — Explanation engine, strategy highlight hook, StrategyChart component with cell highlighting

### Phase 3: Full Game Mode
**Goal**: Users can play a complete blackjack hand from deal through dealer reveal to win/loss/push outcome
**Depends on**: Phase 2
**Requirements**: MODE-02
**Success Criteria** (what must be TRUE):
  1. After the player acts, the dealer flips the hole card and plays out to hard 17 or higher (stands on soft 17)
  2. Win, loss, and push outcomes are displayed clearly before the next hand is dealt
  3. Natural blackjack is resolved immediately without offering action buttons
  4. Split hands play out sequentially; split aces receive exactly one card each
**Plans:** 3/3 plans complete
Plans:
- [x] 03-01-PLAN.md — Engine S17 fix, gameStore, useGameActions hook with FSM tests
- [x] 03-02-PLAN.md — GameTable component family (Dealer/Player/Actions/OutcomeBanner/GameFeedbackBanner)
- [x] 03-03-PLAN.md — Mode wiring, ModeToggle reset symmetry, App.tsx integration, end-to-end smoke

### Phase 4: Stats and Weak Spots
**Goal**: Users can see their accuracy trends and identify which hands they get wrong most often, across sessions
**Depends on**: Phase 3
**Requirements**: STAT-01, STAT-02, STAT-03, STAT-04
**Success Criteria** (what must be TRUE):
  1. User sees session stats — total hands played and percentage of correct strategy decisions — updated after every hand
  2. Stats persist across browser sessions; closing and reopening the app shows the same numbers
  3. User sees accuracy breakdown by hand type: hard totals, soft totals, and pairs shown separately
  4. User sees their most-missed specific hands (e.g. "16 vs 10: 40% correct over 25 hands"), surfaced only after a meaningful sample
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Engine and Strategy | 2/2 | Complete    | 2026-04-27 |
| 2. Drill Mode and Feedback | 2/2 | Complete    | 2026-04-27 |
| 3. Full Game Mode | 3/3 | Complete    | 2026-04-29 |
| 4. Stats and Weak Spots | 0/? | Not started | - |
| 5. UI Polish — Card Visuals + Dealer Animation | 5/5 | Complete    | 2026-04-29 |

### Phase 5: UI polish — real card visuals with suit symbols and dealer reveal animation

**Goal:** Deliver minimalist modern card visuals with suit glyphs, 3D dealer hole-card reveal, per-card dealer hit pacing, fanned hands, polished buttons, and outcome slide-in — matching CONTEXT.md locked decisions across both drill and game modes
**Requirements**: None (CONTEXT.md-driven phase, no new functional requirements)
**Depends on:** Phase 4
**Plans:** 5/5 plans complete

Plans:
- [x] 05-01-PLAN.md — Engine refactor (dealerDrawOne / dealerShouldHit), per-card dealer FSM in useGameActions, cancelDealerTimer wired into ModeToggle (completed 2026-04-29)
- [x] 05-02-PLAN.md — Shared <Card> component + global @keyframes (3D flip, deal-in, banner-slide-in) with reduced-motion override
- [x] 05-03-PLAN.md — Game-mode visual integration (DealerArea, PlayerArea, ActionButtons, OutcomeBanner)
- [x] 05-04-PLAN.md — Drill-mode visual integration (DrillTable, FeedbackBanner)
- [x] 05-05-PLAN.md — Final automated audits + human-verify checkpoint; React key + StrictMode bugs fixed mid-smoke (completed 2026-04-29)
