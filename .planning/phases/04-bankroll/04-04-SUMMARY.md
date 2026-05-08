---
phase: 04-bankroll
plan: 04
subsystem: testing
tags: [vitest, vite, react, zustand, smoke, hooks-rules]

requires:
  - phase: 04-bankroll
    provides: bankrollStore, useBankrollActions, useGameActions bankroll wiring, BetArea/BetPicker/BustScreen/BankrollChip/SettingsPanel
provides:
  - Final automated audit (188 tests, clean build, zero new deps)
  - Human-verify smoke walkthrough of BANK-01..BANK-04
  - Two production fixes uncovered by smoke (Zustand v5 + React 19 stale-render, hooks-after-early-return)
affects: future-phases-with-zustand-subscriptions, future-phases-with-conditional-render

tech-stack:
  added: []
  patterns:
    - "Always call all useStore hooks above any early return — hook count must be stable across renders"
    - "Prefer per-field selectors `useStore((s) => s.field)` over identity selector `useStore()` in Zustand v5 + React 19"

key-files:
  created:
    - .planning/phases/04-bankroll/04-04-SUMMARY.md
  modified:
    - src/components/GameTable/ActionButtons.tsx
    - src/App.tsx
    - src/components/BetArea/BetArea.tsx
    - src/components/GameTable/DealerArea.tsx
    - src/components/GameTable/PlayerArea.tsx
    - src/components/GameTable/GameFeedbackBanner.tsx
    - src/components/GameTable/OutcomeBanner.tsx

key-decisions:
  - "Both smoke-surfaced defects are React-rendering hazards, not bankroll logic bugs — the bankroll subsystem (04-01..04-03) shipped correct"
  - "Hook-rule violation in ActionButtons was invisible to tests because tests render components in isolation; defect only manifests on the gamePhase transition idle→player_turn"
  - "Zustand v5 identity-selector stale-render confirmed as a real-world hazard — codified pattern: always use field selectors"

patterns-established:
  - "Hook ordering: all useStore selectors live at top of component above any conditional return"
  - "Selector style: `useStore((s) => s.field)` is the project standard"

requirements-completed:
  - BANK-01
  - BANK-02
  - BANK-03 # RETRACTED 2026-05-08 by Quick Task 2 — bankroll resets to startingBankroll on each load
  - BANK-04

duration: 25min
completed: 2026-05-08
---

# Plan 04-04: Final Audits + Human-Verify Smoke

**Final smoke gate confirmed BANK-01..BANK-04 end-to-end; surfaced and fixed two React rendering hazards (Zustand identity-selector and hooks-after-early-return) that bankroll-subsystem tests could not catch in isolation.**

## Performance

- **Duration:** ~25 min (audits + smoke + 2 defect fixes)
- **Completed:** 2026-05-08
- **Tasks:** 4 (Task 4 ran due to defect found at checkpoint)
- **Files modified:** 7 (1 from this plan's fix + 6 from earlier informal fix retroactively recorded here)

## Accomplishments

- All automated audits clean: `tsc --noEmit` exits 0; `vitest run` shows 188 tests passing across 12 files; `npm run build` outputs 30.27 kB CSS / 233.36 kB JS with no new warnings; zero new npm dependencies (`package.json` and `package-lock.json` byte-identical to pre-phase)
- Grep audits confirm no auto-deal residue, no drill-mode bankroll imports, no zustand middleware
- Human-verify smoke walkthrough completed at http://localhost:5173/
- BANK-01..BANK-04 confirmed end-to-end functional after defects fixed
- Drill mode confirmed visually and functionally identical to pre-Phase-4

## Task Commits

1. **Task 1: Automated audits** — verification-only, no commit
2. **Task 2: Dev server + smoke checklist** — verification-only, no commit
3. **Task 3: Human-verify smoke walkthrough** — surfaced 2 defects below; fixes in Task 4
4. **Task 4 — Defect fixes:**
   - `0eea4ac` (informal session pre-resume) — fix(04-04): use explicit selectors on all useGameStore subscriptions
   - `69258a6` — fix(04-04): hoist bankroll selectors above early return in ActionButtons

## Files Created/Modified

### Defect 1 fix — Zustand identity-selector stale render (commit `0eea4ac`, pre-resume)
- `src/App.tsx` — replace `const { gameState, lastFeedback } = useGameStore()` with field selectors
- `src/components/BetArea/BetArea.tsx` — `useGameStore((s) => s.gamePhase)`
- `src/components/GameTable/DealerArea.tsx` — `useGameStore((s) => s.gameState)`
- `src/components/GameTable/PlayerArea.tsx` — gameState + gamePhase field selectors
- `src/components/GameTable/ActionButtons.tsx` — gameState + gamePhase field selectors
- `src/components/GameTable/GameFeedbackBanner.tsx` — lastFeedback + gamePhase field selectors
- `src/components/GameTable/OutcomeBanner.tsx` — gameState + gamePhase field selectors

### Defect 2 fix — Hooks-after-early-return in ActionButtons (commit `69258a6`)
- `src/components/GameTable/ActionButtons.tsx` — moved three `useBankrollStore` selectors (`bankroll`, `handBets`, `currentBet`) above the `return null` early exit so hook count stays stable across `gamePhase` transitions

## Decisions Made

- **Defect 1 (Zustand identity selector):** In Zustand v5 + React 19, the no-arg form `useGameStore()` returns a fresh object reference each render via the identity selector. Combined with React 19's batched `useSyncExternalStore` updates, this can fail to trigger re-renders when only one field changes. Per-field selectors (`useGameStore((s) => s.gamePhase)`) return primitive values and update reliably. Codified as a project pattern.
- **Defect 2 (hooks after early return):** ActionButtons originally placed three `useBankrollStore` calls AFTER an early `return null` triggered when `gamePhase ∈ {idle, outcome, natural}`. On Deal, `gamePhase` flips to `player_turn` and the component invokes 3 more hooks than the previous render. React aborts the tree → white screen. The bug was invisible to component tests because tests render with a fixed initial state; only the live phase transition exposes it.

## Deviations from Plan

### Auto-fixed Issues

**1. [Smoke checkpoint defect] Pre-resume Zustand identity-selector fix**
- **Found during:** Pre-resume informal smoke session (2026-05-01)
- **Issue:** "When I press Deal nothing happens" — components subscribed via `const {...} = useGameStore()` did not re-render after `useGameStore.setState({...})` in `dealNext`
- **Fix:** Switched 7 components to per-field selectors
- **Files modified:** see Defect 1 fix list above
- **Verification:** dev server confirmed Deal fires; tests still 188/188; build clean
- **Committed in:** `0eea4ac`

**2. [Smoke checkpoint defect] Hooks-after-early-return causes white screen on Deal**
- **Found during:** Plan 04-04 Task 3 human-verify smoke (2026-05-08)
- **Issue:** Pressing Deal produced a fully white screen. Root cause: ActionButtons called three `useBankrollStore` hooks after an early `return null`; the phase transition idle→player_turn changed the hook count between renders, which React rejects
- **Fix:** Hoisted the three bankroll selectors above the early return
- **Files modified:** `src/components/GameTable/ActionButtons.tsx`
- **Verification:** browser refreshed; user confirmed Deal works; 188/188 tests still pass; clean build
- **Committed in:** `69258a6`

---

**Total deviations:** 2 auto-fixed (both React rendering hazards in components touched by Phase 4 wiring)
**Impact on plan:** No scope creep — both fixes were minimal (5-line and 14-line diffs respectively). The bankroll subsystem itself shipped correct; the failures were in how Phase 4 components subscribed and conditionally rendered. Net 188-test green across both fixes.

## Issues Encountered

- See defects 1 and 2 above. Both were React-rendering issues that escaped Phase 4 unit tests because:
  - Tests render components with a fixed initial state — Defect 2 only fires on the idle→player_turn transition, which a single-render test cannot exercise
  - Tests use `renderToStaticMarkup` (no `@testing-library/react`) — Zustand subscription wiring in Defect 1 is a runtime React concern, not a static-render concern
- Both reinforce the locked decision in 04-04 that human-verify smoke is required to catch UX-level rendering issues. **The smoke gate did its job.**

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- BANK-01: ✓ User configures starting bankroll via SettingsPanel; persists in localStorage
- BANK-02: ✓ BetPicker + deduct on deal + credit on resolve + double/split math + affordability gating all confirmed
- BANK-03: ✓ Bankroll + settings persist across browser refresh; in-flight hand forfeits as designed (RETRACTED 2026-05-08 by Quick Task 2 — see annotation directly below)
- **RETRACTED 2026-05-08 (Quick Task 2):** BANK-03 redefined — bankroll resets to settings.startingBankroll on each page load. Settings and lastBet still persist. See `.planning/quick/2-reset-bankroll-to-startingbankroll-on-ea/` for the retraction record.
- BANK-04: ✓ SettingsPanel reset (3-second armed double-confirm) and BustScreen reset (single-click recovery) both verified
- Drill mode regression: ✓ identical to before Phase 4
- Phase 5 polish: ✓ card animations, dealer reveal, strategy highlight all still work
- Milestone v1.0 is now feature-complete (Phases 1-5 all done).

---
*Phase: 04-bankroll*
*Completed: 2026-05-08*
