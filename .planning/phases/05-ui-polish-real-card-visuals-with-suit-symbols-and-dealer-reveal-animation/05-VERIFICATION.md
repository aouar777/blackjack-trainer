---
phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation
verified: 2026-04-29T15:35:00Z
status: passed
score: 15/15 must-haves verified
re_verification: false
---

# Phase 5: UI Polish — Real Card Visuals with Suit Symbols and Dealer Reveal Animation

**Phase Goal:** Visual + interaction polish layer over the now-functional Blackjack app — real-looking cards, suit glyphs, fanned hands, 3D hole-card flip, per-card dealer pacing, slide-in outcome banner. Game logic unchanged (additive engine surface only).
**Verified:** 2026-04-29T15:35:00Z
**Status:** passed
**Re-verification:** No — initial verification
**Human Smoke:** User manually approved after 2 fix iterations (confirmed in 05-05-SUMMARY.md)

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Cards render real suit glyphs (♠♥♦♣) with red/black color convention | VERIFIED | `Card.tsx` SUIT_GLYPH + SUIT_IS_RED maps; `text-red-600` for hearts/diamonds, `text-gray-900` for spades/clubs |
| 2 | Card back is SVG/gradient, not a `?` placeholder | VERIFIED | `Card.tsx` lines 91-113: indigo gradient + geometric SVG cross/grid pattern; no text content on back face |
| 3 | Card sizing is responsive (sm/md/lg) | VERIFIED | `SIZE_CLASSES` record in `Card.tsx`: `sm:'w-10 sm:w-12'`, `md:'w-14 sm:w-16 md:w-20'`, `lg:'w-20 sm:w-24 md:w-28'` |
| 4 | CSS animations exist: card-deal-in (slide), banner-slide-in, 3D rotateY flip | VERIFIED | `src/index.css`: `@keyframes card-deal-in` (translate+rotate), `@keyframes banner-slide-in` (translateY+scale), `.card-flip-inner` transition rotateY 400ms |
| 5 | Per-card dealer pacing: DEALER_DRAW_DELAY_MS=600ms, DEALER_HIT_DELAY_MS=400ms | VERIFIED | `useGameActions.ts` lines 43-44; `scheduleNextDraw` uses delay conditionally |
| 6 | Engine refactor additive: dealerPlay kept, dealerDrawOne + dealerShouldHit added | VERIFIED | `gameState.ts` exports all three at lines 264, 287, 297 |
| 7 | prefers-reduced-motion at two layers: CSS @media AND JS matchMedia | VERIFIED | CSS: `index.css` line 60 `@media (prefers-reduced-motion: reduce)` disables all Phase 5 animations; JS: `useGameActions.ts` line 39 `window.matchMedia('(prefers-reduced-motion: reduce)').matches` gates timer delays |
| 8 | Backdrop: clean light gray bg-gray-50, NOT casino felt | VERIFIED | `App.tsx` line 62: `min-h-screen bg-gray-50` |
| 9 | Fanned/overlapping cards: -ml-6 negative margin | VERIFIED | All three card containers (DealerArea, PlayerArea, DrillTable) use `[&>*+*]:-ml-6 sm:[&>*+*]:-ml-8` |
| 10 | Active-hand glow: ring-2 ring-amber + scale-[1.03] | VERIFIED | `PlayerArea.tsx` line 44: `ring-2 ring-amber-400 ring-offset-2 ring-offset-gray-50 scale-[1.03] z-10 motion-reduce:scale-100 motion-reduce:ring-1` |
| 11 | Refined buttons: hover:scale-105, active:scale-95, disabled polish | VERIFIED | `ActionButtons.tsx` + `DrillTable.tsx` both use identical `baseBtn` constant with hover/active/disabled/motion-reduce variants |
| 12 | cancelDealerTimer wired into ModeToggle | VERIFIED | `ModeToggle.tsx` line 10: `cancelDealerTimer()` is the first call in `handleSetMode` |
| 13 | gamePhase='dealer_play' actually fires at runtime | VERIFIED | `useGameActions.ts` line 63: `useGameStore.setState({ gamePhase: 'dealer_play', ... })` inside `startDealerLoop`; timer loop tests confirm it fires after DEALER_HIT_DELAY_MS |
| 14 | Card consumed by both modes (game + drill) | VERIFIED | Game: DealerArea, PlayerArea, OutcomeBanner all import `Card`; Drill: DrillTable imports and uses `Card` for both dealer upcard and player hand |
| 15 | React keys use cardId (not positional) at all Card render sites | VERIFIED | All four sites (DealerArea, PlayerArea, OutcomeBanner, DrillTable) use `key={cardId(card)}`; confirmed by grep showing cardId used at lines 54, 73, 74, 90 respectively |

**Score:** 15/15 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/components/Card/Card.tsx` | Presentational Card with rank/suit/faceDown/isNew/size props | VERIFIED | 117 lines; complete implementation with SUIT_GLYPH, SUIT_IS_RED, SIZE_CLASSES, 3D flip wiring |
| `src/components/Card/cardId.ts` | WeakMap stable key helper | VERIFIED | 23 lines; WeakMap-based; mints sequential numeric id per card object |
| `src/index.css` | 3D flip classes + deal-in + banner keyframes + reduced-motion block | VERIFIED | All six CSS constructs present: `.card-flip-container`, `.card-flip-inner`, `.is-face-down`, `.card-face`/`.card-back`, `@keyframes card-deal-in`, `@keyframes banner-slide-in`, `@media (prefers-reduced-motion)` |
| `src/hooks/useGameActions.ts` | Per-card dealer loop with cancelDealerTimer + prefersReducedMotion | VERIFIED | Module-scoped `dealerTimerId`; `cancelDealerTimer()`; `startDealerLoop()`; `scheduleNextDraw()`; `prefersReducedMotion()` via matchMedia |
| `src/engine/gameState.ts` | Additive exports: dealerShouldHit + dealerDrawOne, dealerPlay unchanged | VERIFIED | All three functions present; dealerPlay at line 264, dealerShouldHit at 287, dealerDrawOne at 297 |
| `src/components/GameTable/DealerArea.tsx` | Card-based, fan layout, hole-card faceDown, useEffect-guarded prevCardsRef | VERIFIED | `useEffect` guards `prevCardsRef.current` mutation; `faceDown={isHoleCard && !holeRevealed}`; fan via -ml-6 |
| `src/components/GameTable/PlayerArea.tsx` | Card-based, fan, amber glow ring on active hand, useEffect-guarded prevHandCardsRef | VERIFIED | `useEffect` guards `prevHandCardsRef.current`; active hand gets `ring-2 ring-amber-400 scale-[1.03]`; opacity-70 on inactive hands |
| `src/components/GameTable/ActionButtons.tsx` | baseBtn constant with hover/active/disabled/motion-reduce | VERIFIED | `baseBtn` defined at line 6; all four buttons use it |
| `src/components/GameTable/OutcomeBanner.tsx` | banner-slide-in, Card size=sm, outcomeRingClass, polished Next Hand button | VERIFIED | `banner-slide-in` on each outcome div; `<Card size="sm">`; `outcomeRingClass()` helper; Next Hand button uses hover/active/motion-reduce |
| `src/components/DrillTable/DrillTable.tsx` | Card-based, fan, polished buttons, prevCardsRef in useEffect | VERIFIED | `useEffect` guards mutation; `-ml-6` fan; `baseBtn` on all four drill buttons |
| `src/components/FeedbackBanner/FeedbackBanner.tsx` | banner-slide-in on root, Phase 2 not broken | VERIFIED | `banner-slide-in` class on root div; component structure unchanged from Phase 2 |
| `src/components/ModeToggle/ModeToggle.tsx` | cancelDealerTimer imported and called first in handleSetMode | VERIFIED | Import at line 4; call at line 10 (first line of handleSetMode) |
| `src/store/gameStore.ts` | GameModePhase includes 'dealer_play' | VERIFIED | Line 9 in the union type; store structure from Phase 3 intact |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `useGameActions.scheduleNextDraw` | `gameStore` | `useGameStore.setState({ gamePhase: 'dealer_play' })` | WIRED | Line 63 in useGameActions.ts |
| `ModeToggle.handleSetMode` | `useGameActions.cancelDealerTimer` | import + direct call | WIRED | ModeToggle.tsx lines 4, 10 |
| `DealerArea` | `Card` | import + `key={cardId(card)}` + `faceDown` prop | WIRED | DealerArea.tsx lines 5-6, 46-60 |
| `PlayerArea` | `Card` | import + `key={cardId(card)}` + active-ring classes | WIRED | PlayerArea.tsx lines 5-6, 68-79 |
| `OutcomeBanner` | `Card` | import + `key={cardId(card)}` + `size="sm"` + outcomeRingClass | WIRED | OutcomeBanner.tsx lines 4-5, 72-81 |
| `DrillTable` | `Card` | import + `key={cardId(card)}` + isNew/animationDelayMs | WIRED | DrillTable.tsx lines 8-9, 77, 89-95 |
| `Card` CSS flip | `index.css` | `.card-flip-container` / `.card-flip-inner` / `.is-face-down` class names | WIRED | Card.tsx applies all three class names; defined in index.css |
| `FeedbackBanner` | `banner-slide-in` keyframe | class name on root div | WIRED | FeedbackBanner.tsx line 24 applies `banner-slide-in` |
| `prefersReducedMotion()` JS | `window.matchMedia` | typeof window guard + `.matches` | WIRED | useGameActions.ts lines 36-41 |

---

### Requirements Coverage

Phase 5 is polish-only; no REQUIREMENTS.md IDs were assigned to this phase. Coverage is driven entirely by CONTEXT.md locked decisions, all of which are verified above.

---

### Anti-Patterns Found

No blockers or warnings found.

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| None | — | — | — | — |

Specific checks performed:
- No `return null` / placeholder JSX in Card component (substantive 117-line implementation)
- No `?` text in card back (SVG geometric pattern)
- No naked `card.rank`/`card.suit` text spans outside `<Card>` wrapper anywhere in components
- No `TODO`/`FIXME`/`PLACEHOLDER` comments in modified files
- `prevCardsRef.current` mutation is inside `useEffect` in all three files (DealerArea, PlayerArea, DrillTable) — StrictMode-safe
- No positional `key={i}` on `<Card>` elements at any of the four render sites

---

### Human Verification Required

Human smoke was already performed and approved. The 05-05-SUMMARY.md documents:
- Two smoke iterations executed by the user
- First iteration surfaced React key and StrictMode ref bugs (both fixed)
- Second iteration resulted in explicit user approval

No further human verification is required.

---

### Test Suite and Build

| Check | Result |
|-------|--------|
| `npm test` | 130/130 green (8 test files) |
| `npm run build` | Clean — tsc + vite, 0 errors, 0 warnings |

---

## Summary

Phase 5 goal is fully achieved. All 15 locked decisions from CONTEXT.md are verified in the actual codebase:

1. The shared `Card` component delivers real card visuals: Unicode suit glyphs with correct color convention, responsive sizing, and an indigo gradient + SVG geometric back (no `?` placeholder).
2. CSS animations are complete: 3D rotateY hole-card flip (400ms), deal-in slide keyframe (240ms), banner slide-in keyframe (300ms), all disabled by `@media (prefers-reduced-motion)`.
3. Per-card dealer pacing is live: `DEALER_DRAW_DELAY_MS=600`, `DEALER_HIT_DELAY_MS=400`, `gamePhase='dealer_play'` fires at runtime during the dealer loop.
4. The engine refactor is strictly additive: `dealerPlay` is unchanged; `dealerDrawOne` and `dealerShouldHit` are new exports.
5. Reduced-motion is honored at both layers: CSS `@media` and JS `window.matchMedia` in `prefersReducedMotion()`.
6. Both modes are fully polished: game mode (DealerArea, PlayerArea, ActionButtons, OutcomeBanner) and drill mode (DrillTable, FeedbackBanner) all consume the shared `<Card>` component.
7. React correctness patterns are in place: `cardId` WeakMap keys at all four render sites, `prevCardsRef` mutations deferred to `useEffect` in all three stateful components.
8. Phases 2 (FeedbackBanner) and 3 (gameStore) are confirmed unbroken — FeedbackBanner has `banner-slide-in` and is structurally intact; gameStore includes `dealer_play` in its `GameModePhase` union and has not regressed.

---

_Verified: 2026-04-29T15:35:00Z_
_Verifier: Claude (gsd-verifier)_
