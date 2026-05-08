---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: unknown
last_updated: "2026-05-08T12:00:00Z"
progress:
  total_phases: 5
  completed_phases: 5
  total_plans: 16
  completed_plans: 16
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-04-27)

**Core value:** Help players internalize basic blackjack strategy by giving immediate, visual feedback on every decision
**Current focus:** Milestone v1.0 feature-complete — all 5 phases done

## Current Position

Phase: 5 of 5 (all complete)
Plan: 16 of 16 complete
Status: Milestone Complete
Last activity: 2026-05-08 — Quick Task 2 complete: BANK-03 retracted; bankroll resets to startingBankroll on each page load (settings + lastBet still persist).

Progress: [██████████] 100%

## Performance Metrics

**Velocity:**
- Total plans completed: 8
- Average duration: 5.9 min
- Total execution time: ~47 min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-engine-and-strategy | 2 | 10 min | 5 min |
| 02-drill-mode-and-feedback | 2 | 13 min | 6.5 min |
| 03-full-game-mode | 3 | ~34 min | ~11 min |
| 05-ui-polish | 4 (of 4) | ~16 min | ~4 min |

**Recent Trend:**
- Last 5 plans: 4 min, 8 min, 5 min, 5 min, 7 min
- Trend: Stable

*Updated after each plan completion*
| Phase 05 P04 | 2 | 2 tasks | 2 files |
| Phase 04-bankroll P02 | 5min | 3 tasks | 3 files |
| Phase 04-bankroll P03 | 10min | 3 tasks | 10 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Roadmap: Client-side only (Vite + React + Zustand + Tailwind, no backend, localStorage for stats)
- Roadmap: Engine-first build order — pure TypeScript engine tested before any UI to catch ace counting and split state bugs early
- Roadmap: Drill mode before full game mode — validates feedback loop at lowest complexity
- Plan 01-01: Import `defineConfig` from `vitest/config` (not `vite`) — required for TypeScript verbatimModuleSyntax to recognize the `test` field
- Plan 01-01: Use `import type` for Card in engine files — TypeScript verbatimModuleSyntax requires explicit type-only imports
- Plan 01-01: softAces variable pattern for calculateTotal — tracks aces still counted as 11, enabling correct isSoft derivation
- Plan 01-02: getCorrectAction returns D regardless of double availability — caller substitutes H; keeps strategy table pure
- Plan 01-02: Dealer peek only on A/10-value upcard — standard Vegas rule; non-A/non-10 cannot produce natural
- Plan 01-02: Shoe reshuffle when < 52 cards remain at deal — safe threshold per research recommendation
- Plan 02-01: Tailwind @tailwindcss/vite plugin added alongside react(); vitest/config import preserved
- Plan 02-01: drillStore has no actions — useDrillActions hook updates state externally via useDrillStore.setState()
- Plan 02-01: Natural-skipping loop in dealNext capped at 100 iterations to guarantee termination
- Plan 02-01: App.css deleted; all styling via Tailwind classes
- Plan 02-02: Template dispatch to pairExplanation/softExplanation/hardExplanation functions — avoids 270 static strings
- Plan 02-02: HighlightKey.playerKey for pairs is single-card value (Ace=11, face=10, pip=parseInt) matching pairs table indexing
- Plan 02-02: highlightKey is null during awaiting_action phase — no stale highlight while user considers current hand
- Plan 03-01: S17 fix — while(total<17) replaces broken while(total<17||(total===17&&!isSoft)); removes latent refactor trap
- Plan 03-01: gameStore separate from drillStore — needs dealer_reveal/dealer_play/outcome/natural states not in drillPhase
- Plan 03-01: Game mode shows naturals (gamePhase='natural') unlike drill mode which skips them — intentional opposite behavior
- Plan 03-01: runDealerPlay is private inside useGameActions module, not exposed to consumers
- Plan 03-01: gameStore.test.ts double cast (as unknown as Record<string, unknown>) required by TypeScript verbatimModuleSyntax strict check
- Plan 03-02: ActionButtons returns null during idle/outcome/natural; renders disabled during dealer_reveal/dealer_play — layout preserved
- Plan 03-02: GameFeedbackBanner has no Next Hand button — OutcomeBanner owns that responsibility (single responsibility)
- Plan 03-02: GameTable useEffect checks gamePhase === 'idle' before calling dealNext — safe for future mode-toggle re-mounts
- Plan 03-03: Bug A: playerHit auto-advances on total >= 21 (was > 21). Covers stuck-21 scenarios in normal play and after split.
- Plan 03-03: Bug B: App.tsx effect on `mode` change redeals when target store is empty — fixes drill->game->drill stuck spinner.
- Plan 03-03: Bug C: useGameActions substitutes 'H' for 'D' when double unavailable; same for 'P'/split. Aligns with Plan 01-02 contract that getCorrectAction returns raw strategy and caller substitutes.
- Plan 03-03: Bug D (dealer blackjack auto-reveal) confirmed as expected Vegas peek behavior; no code change.
- Plan 05-01: Module-scoped let dealerTimerId (not useRef) — useGameActions called from multiple components; fresh closures would not share a useRef
- Plan 05-01: Belt-and-suspenders race protection — ModeToggle calls cancelDealerTimer() AND timer callbacks self-check gamePhase === 'dealer_play'
- Plan 05-01: DEALER_HIT_DELAY_MS=400 kept for initial reveal pause; DEALER_DRAW_DELAY_MS=600 for between-draws pacing
- Plan 05-01: prefersReducedMotion() read at call time via window.matchMedia — no React hook needed for JS pacing path
- Plan 05-02: Pattern B (react-dom/server renderToStaticMarkup) for Card tests — @testing-library/react not installed, no new deps allowed
- Plan 05-02: No overflow:hidden on card-flip-container — explicit CSS comment guards Safari 3D context requirement
- Plan 05-02: -webkit-backface-visibility: hidden on both .card-face and .card-back — Safari 3D flip requirement
- Plan 05-02: animationDelayMs set as inline style (not class) — enables per-card stagger without CSS specificity conflicts
- Plan 05-02: Card component is purely presentational — zero store reads, no engine logic imports except Suit/Rank types
- Plan 05-03: DOM natural paint order used for fan z-stacking — no inline zIndex needed; later siblings paint over earlier
- Plan 05-03: outcomeRingClass separate from outcomeColorClass — ring on Card vs background tint on banner div
- Plan 05-03: prevCountRef (single) for DealerArea; prevCountsRef (array) for PlayerArea — dealer one hand, player can split
- Plan 05-03: Positional composite key i-j for player cards — avoids rank+suit collision in 6-deck shoe
- [Phase 05]: prevHandCountRef resets to 0 on dealing-state early return so new hand cards all animate in
- [Phase 05]: Drill mode uses ring-1 ring-gray-200 (inactive styling) not active-hand glow ring — single hand, no split in drill
- [Phase 05]: baseBtn constant in DrillTable matches game-mode polish — hover:scale-105, active:scale-95, motion-reduce overrides
- Plan 05-05: Card React keys MUST be stable per Card object — use cardId WeakMap helper. Positional keys (key={i}) cause React to reuse components and break per-card mount animations.
- Plan 05-05: Component refs that derive from props (e.g. prevCardsRef tracking previous cards array) MUST be mutated in useEffect, never during render. StrictMode's double-render-invocation pollutes the value otherwise.
- Plan 05-05: Visual smoke testing required two iterations — Phase 5 polish was UX-blind to React-internals concerns until live testing surfaced them.
- Plan 04-01: bankrollStore subscribe window guard must be inside callback body (not wrapping subscribe registration) — subscribe always registers but only writes when window exists; enables test stubs that run after module load
- Plan 04-01: Money as whole-dollar integers; Math.round on bet input, Math.floor on player_blackjack 3:2 payout (Math.floor(bet*2.5))
- Plan 04-01: deductSplitBet inserts at activeHandIndex+1 NOT appended — mirrors engine playerSplit insertion logic (gameState.ts lines 226-235)
- Plan 04-01: currentBet and handBets NOT persisted to localStorage — transient in-flight state; browser-refresh-mid-hand = forfeit (accepted limitation)
- [Phase 04-bankroll]: Module-scope bankroll helpers in useGameActions mirror hook functions for non-React contexts (scheduleNextDraw)
- [Phase 04-bankroll]: creditOutcomes called BEFORE gameStore.setState in scheduleNextDraw to ensure subscriber consistency
- [Phase 04-bankroll]: Mode-switch forfeits in-flight bet: ModeToggle clears currentBet+handBets, bankroll stays deducted (casino-realistic, no exit exploit)
- Plan 04-03: validateBet exported as pure helper from BetPicker for direct unit testing — Zustand v5 SSR getInitialState() prevents dynamic setState from affecting renderToStaticMarkup
- Plan 04-03: BustScreen direct single-click reset (recovery); SettingsPanel 3-second armed double-confirm (destructive) — same action, different contexts, different patterns
- Plan 04-03: SettingsPanel fields autosave on blur via updateSettings (no Save button) — simpler UX per plan guidance
- Plan 04-03: Gear icon visible in both drill and game modes — user may configure bankroll settings before switching modes
- Plan 04-04: Zustand v5 + React 19 identity selector (`useStore()` no-arg) can fail to trigger re-renders due to fresh-object-reference + batched useSyncExternalStore; project standard is per-field selectors `useStore((s) => s.field)` — applied across all useGameStore subscribers (commit 0eea4ac)
- Plan 04-04: All useStore hooks MUST be called above any conditional `return null` — hook count must stay stable across renders. ActionButtons hook-rule violation caused white screen on Deal because phase transition idle→player_turn changed hook count (commit 69258a6). Component tests miss this class of bug because they render in isolation
- Quick Task 1: creditOutcomes contract split — credit-only; transient bet state (currentBet/handBets) preserved through outcome phase, cleared by next placeBet via new clearBets() action. Required so OutcomeBanner can render ChipStack from still-populated handBets. lastBet persisted alongside bankroll/settings in localStorage.
- Quick Task 2 (RETRACTION): BANK-03 redefined — bankroll value is NOT persisted across browser reloads. Each page load resets bankroll to current settings.startingBankroll. `settings` and `lastBet` still persist (BANK-01 unchanged; Quick Task 1 unchanged). `currentBet`/`handBets` remain transient. Reason: user decided depleted bankrolls carrying across sessions was friction; clean-slate-per-session preferred over manual reset. DO NOT REINTRODUCE BANKROLL PERSISTENCE in future plans.

### Roadmap Evolution

- Phase 5 added: UI polish — real card visuals with suit symbols and dealer reveal animation
- Phase 4 swapped 2026-04-29: was "Stats and Weak Spots" (STAT-01..04, never planned), now "Bankroll" (BANK-01..04). User decision; PROJECT scope updated to allow virtual bankroll (still no real-money handling).

### Pending Todos

None.

### Blockers/Concerns

None.

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 1 | Per-hand stacked chip visual + persist last bet across hands (clamped to bankroll) | 2026-05-08 | d3fc811 | [1-per-hand-stacked-chip-visual-persist-las](./quick/1-per-hand-stacked-chip-visual-persist-las/) |
| 2 | Reset bankroll to startingBankroll on each page load (BANK-03 retraction) | 2026-05-08 | 9f78f6b | [2-reset-bankroll-to-startingbankroll-on-ea](./quick/2-reset-bankroll-to-startingbankroll-on-ea/) |

## Session Continuity

Last session: 2026-05-08
Stopped at: Quick Task 2 complete — BANK-03 retracted; bankroll resets to startingBankroll on each page load
Resume file: .planning/quick/2-reset-bankroll-to-startingbankroll-on-ea/2-SUMMARY.md
