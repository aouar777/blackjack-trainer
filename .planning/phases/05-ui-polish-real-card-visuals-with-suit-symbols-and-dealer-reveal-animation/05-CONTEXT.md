# Phase 5: UI polish — real card visuals with suit symbols and dealer reveal animation - Context

**Gathered:** 2026-04-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Visual + interaction polish layer on top of the now-functional Blackjack app. Game logic, FSM, and engine surface are FIXED — Phase 5 only changes how things look and animate. Cards become real-looking visuals with suits, the dealer reveal animates, hands of cards display naturally, and key transitions feel deliberate. No new gameplay capabilities, no new requirements, no rule changes.

</domain>

<decisions>
## Implementation Decisions

### Card visual style
- **Aesthetic:** Minimalist modern — rounded corners, soft shadows, large central rank + suit glyph, no corner pips. Like a clean iOS-style card game, not a Bicycle deck.
- **Card back:** Solid color (or subtle gradient) with a centered minimal logo / pattern. Replaces the current `?` placeholder.
- **Suits:** Unicode glyphs (♠ ♥ ♦ ♣). Standard color convention — red for hearts/diamonds, black for spades/clubs.
- **Card sizing:** Responsive scaling — large on desktop, compact on mobile. Cards adapt to the available container width.

### Animation scope
- **Deal-in:** Slide from a logical "deck position" (top-right of dealer area). Cards fly in one at a time with ~150ms stagger between cards. Casino-feel, clearly shows dealing order.
- **Hole-card flip on dealer reveal:** 3D flip via CSS `transform: rotateY` + `transform-style: preserve-3d`. ~400ms. The hole card visibly rotates 180° to reveal its face when the dealer phase begins.
- **Per-card dealer hits:** Dealer draws one card at a time with ~500-700ms pacing between draws (matches "casino pacing" feel decision). **This requires an engine refactor** — split `dealerPlay(state)` into a `dealerDrawOne(state)` helper plus an iterating hook so the UI can render between draws. The currently-unused `'dealer_play'` GameModePhase finally gets used during this sequence.
- **Outcome reveal:** Subtle highlight + slide-in banner. OutcomeBanner slides in from below with a slight scale-up. Player hand gets a colored ring (green for win, red for loss/bust, yellow for push). No confetti, no shake — tasteful.

### Table layout & backdrop
- **Backdrop:** Keep the current clean light gray. NOT casino green felt. NOT dark mode. The training-tool / app-like feel is intentional — a strategy trainer first, casino game second.
- **Hand display:** Cards within a single hand are fanned / overlapping (~30-40% horizontal offset). Looks like a real held hand. Compact even with 5+ cards.
- **Active hand indicator (splits):** Glowing ring + scale-up. Active hand gets a subtle colored glow ring (gold or accent) and scales ~1.05x. Inactive hands dim slightly. Replaces the current "thicker blue border" approach.
- **Action buttons:** Refined current style — keep colored buttons (red Hit, green Stand, yellow Double, blue Split) but add: hover scale + subtle shadow lift, click press-down feedback, polished disabled state, optional small icon next to label. Modern feel without committing to chip styling.

### Animation tech
- **Animation feel / pacing:** Casino pacing — 400-600ms typical animation duration, deliberate easing (e.g. ease-out / cubic-bezier ramps). Matches the per-card dealer pacing. Not snappy, not slow — deliberate.
- **Accessibility:** Respect `prefers-reduced-motion`. When the user has this set, animations are disabled or reduced to <100ms simple opacity transitions. Cards still flip / reveal but instantly. Standard CSS media query approach (or `matchMedia` if needed in JS).

### Claude's Discretion
- **Animation library** — Pure CSS, Framer Motion, or React Spring. Pick during planning based on which animations end up most complex. Bias toward minimal deps if pure CSS handles 90% of needs; reach for Framer Motion if `AnimatePresence` / `layoutId` becomes essential for the deck-to-hand slide.
- **Performance target** — No locked device target. Aim for smooth on a typical dev laptop; deal with mobile/low-end perf if it becomes a problem during smoke testing.
- **Card back logo/pattern** — User said "minimal logo or pattern" but didn't specify what. Pick something tasteful (geometric, no branding).
- **Color palette / specific shadow values / typography** — All visual taste details left to Claude during implementation.
- **Glow ring color for active hand** — Gold or accent. Pick what looks best with the overall palette.
- **Outcome ring colors** — Green/red/yellow standard but exact shades are Claude's call.
- **Mode toggle / header / stats / strategy chart placement** — Not discussed; Claude can refresh styling consistently with the rest of the polish but no redesign mandated.

</decisions>

<specifics>
## Specific Ideas

- The `'dealer_play'` GameModePhase already declared but unused (per Phase 3 verifier note) is the natural target for the per-card dealer animation refactor. The `gameStore` already supports it; only `useGameActions.runDealerPlay` and `gameState.dealerPlay` need refactoring.
- The current 400ms reveal pause stays — it's the moment between standing and the first dealer card flip. After that, dealer draws are spaced ~500-700ms apart.
- Reference feel: clean iOS card games, training-tool vibe, not Vegas. Cards are the focal point against a quiet background.

</specifics>

<deferred>
## Deferred Ideas

- **Chip betting / stakes simulation** — out of original PROJECT scope, not added by this phase
- **Sound effects** (card slide, chip clink, dealer voice) — would be its own phase if desired
- **Mobile gesture controls** (swipe to deal, tap to flip) — defer
- **Dark mode toggle** — user picked "keep clean light"; could add later if requested
- **Themed / illustrated card faces** (custom kings/queens art) — explicitly chose minimalist over themed
- **Confetti / shake / punchy outcome animations** — explicitly chose subtle over punchy
- **Casino green felt backdrop** — explicitly chose clean light
- **Header / stats / strategy chart redesign** — not in scope; can be a polish-2 phase if desired

</deferred>

---

*Phase: 05-ui-polish-real-card-visuals-with-suit-symbols-and-dealer-reveal-animation*
*Context gathered: 2026-04-29*
