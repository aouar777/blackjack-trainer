# Phase 5: UI Polish — Real Card Visuals with Suit Symbols and Dealer Reveal Animation - Research

**Researched:** 2026-04-29
**Domain:** React CSS animations, component refactor, game loop timing
**Confidence:** HIGH

## Summary

Phase 5 is a pure visual and interaction polish layer. The engine is stable; no logic changes are required except one structural refactor: splitting `dealerPlay()` into a `dealerDrawOne()` helper plus an effect-driven iteration loop so the UI can render between individual dealer draws. Every other change is component-level: a new shared `<Card>` component, CSS animation classes, and Tailwind v4 utility upgrades to existing layout.

The animation library question resolves clearly in favor of **pure CSS + Tailwind motion variants with zero new runtime dependencies**. The four animation types required (slide-in, 3D flip, outcome banner mount, button hover) are all achievable with CSS `@keyframes`, `transition`, and `transform`. Framer Motion's value-adds (`AnimatePresence`, `layoutId` for shared-element transitions, cross-component presence coordination) are not needed given the app's single-page layout with no route transitions and no components moving between DOM subtrees. Adding the `motion` package (~34 KB gzipped for the `motion` component, or ~15 KB for `LazyMotion + domAnimation`) to a SPA with 10 components and no other heavy deps is unjustifiable when vanilla CSS handles every listed requirement.

The `dealer_play` GameModePhase is already declared in `gameStore.ts` and already referenced in `GameFeedbackBanner.tsx` — it simply is never set at runtime today. The per-card dealer refactor activates it. Cleanup of stale `setTimeout` chains must be done via `useRef` to avoid re-triggering effects, since `useEffect` cleanup runs before the next effect fires, not before each scheduled callback.

**Primary recommendation:** Pure CSS animations (Tailwind `motion-safe:` variant + custom `@keyframes` in `src/index.css`) with no new npm dependencies. Engine refactor is additive (new `dealerDrawOne` function, existing `dealerPlay` stays for tests). New `<Card>` component at `src/components/Card/Card.tsx` shared by both `DealerArea`, `PlayerArea`, and `DrillTable`.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Card visual style:**
- Aesthetic: Minimalist modern — rounded corners, soft shadows, large central rank + suit glyph, no corner pips. iOS-style, not Bicycle deck.
- Card back: Solid color (or subtle gradient) with centered minimal logo / pattern. Replaces current `?` placeholder.
- Suits: Unicode glyphs (♠ ♥ ♦ ♣). Standard color convention — red for hearts/diamonds, black for spades/clubs.
- Card sizing: Responsive scaling — large on desktop, compact on mobile.

**Animation scope:**
- Deal-in: Slide from logical "deck position" (top-right of dealer area). Cards fly in one at a time with ~150ms stagger. Casino-feel, shows dealing order.
- Hole-card flip: 3D flip via CSS `transform: rotateY` + `transform-style: preserve-3d`. ~400ms. Hole card rotates 180° to reveal face when dealer phase begins.
- Per-card dealer hits: One card at a time with ~500-700ms pacing. Requires engine refactor — split `dealerPlay(state)` into `dealerDrawOne(state)` helper plus iterating hook. `'dealer_play'` GameModePhase used during this sequence.
- Outcome reveal: Subtle highlight + slide-in banner. OutcomeBanner slides in from below with slight scale-up. Player hand gets colored ring (green/red/yellow). No confetti, no shake.

**Table layout & backdrop:**
- Backdrop: Keep current clean light gray. NOT casino green felt. NOT dark mode.
- Hand display: Cards within a hand are fanned/overlapping (~30-40% horizontal offset).
- Active hand indicator: Glowing ring + scale-up. Active hand gets subtle colored glow ring (gold/accent) + scales ~1.05x. Inactive hands dim slightly. Replaces current "thicker blue border."
- Action buttons: Refined current style — keep colored buttons (red/green/yellow/blue) but add hover scale + shadow lift, click press-down feedback, polished disabled state, optional small icon next to label.

**Animation tech:**
- Animation feel/pacing: Casino pacing — 400-600ms typical, deliberate easing (ease-out / cubic-bezier). Matches per-card dealer pacing.
- Accessibility: Respect `prefers-reduced-motion`. Animations disabled or reduced to <100ms opacity transitions. Standard CSS media query approach (or `matchMedia` if needed in JS).

### Claude's Discretion
- Animation library: Pure CSS, Framer Motion, or React Spring. Bias toward minimal deps if pure CSS handles 90% of needs.
- Performance target: No locked device target. Aim for smooth on a typical dev laptop.
- Card back logo/pattern: User said "minimal logo or pattern" — pick something tasteful.
- Color palette / specific shadow values / typography: All left to Claude.
- Glow ring color for active hand: Gold or accent.
- Outcome ring colors: Green/red/yellow standard but exact shades are Claude's call.
- Mode toggle / header / stats / strategy chart placement: Not discussed; can refresh consistently but no redesign mandated.

### Deferred Ideas (OUT OF SCOPE)
- Chip betting / stakes simulation
- Sound effects (card slide, chip clink, dealer voice)
- Mobile gesture controls (swipe to deal, tap to flip)
- Dark mode toggle
- Themed / illustrated card faces (custom kings/queens art)
- Confetti / shake / punchy outcome animations
- Casino green felt backdrop
- Header / stats / strategy chart redesign
</user_constraints>

---

## Standard Stack

### Core (no new deps required)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Tailwind CSS v4 | `^4.2.4` (installed) | Utility classes, `motion-safe:` variant, `ring-*`, `scale-*`, `transition-*` | Already installed; v4 ships `motion-safe:` built-in |
| CSS `@keyframes` | browser native | Custom slide-in and deal animations | Zero cost, already available via `src/index.css` |
| React `useEffect` + `setTimeout` | React 19 (installed) | Per-card dealer pacing loop | Already used in `useGameActions.ts` line 123 |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Pure CSS + Tailwind | `motion` (npm) | `motion` adds ~15-34 KB gzipped. Worth it only if `AnimatePresence` (unmount transitions) or `layoutId` (shared-element move) are needed. Neither is required here — the OutcomeBanner slide-in works with a CSS `@keyframes` on mount, and deck-to-hand slide uses a fixed origin coordinate not a DOM-to-DOM FLIP. |
| Pure CSS + Tailwind | `react-spring` | `react-spring` (~28 KB) is physics-based — excellent for drag/throw gestures. None of Phase 5 needs physics. |
| `useEffect` setTimeout chain | `setInterval` | `setInterval` is harder to cancel cleanly for a variable-count loop (dealer draws 0-N cards). The `setTimeout` recursive pattern is cleaner: schedule next draw only after state update lands. |

**Installation:** No new packages required.

---

## Architecture Patterns

### Recommended Project Structure (additions only)

```
src/
├── components/
│   ├── Card/
│   │   └── Card.tsx          # NEW — shared card component, used by DealerArea, PlayerArea, DrillTable
│   ├── GameTable/
│   │   ├── DealerArea.tsx    # REFACTOR — replace inline <span> with <Card>; add hole-card flip state
│   │   ├── PlayerArea.tsx    # REFACTOR — replace inline <span> with <Card>; add fan layout + glow ring
│   │   ├── ActionButtons.tsx # REFACTOR — add hover/press transitions
│   │   ├── OutcomeBanner.tsx # REFACTOR — add slide-in animation on mount
│   │   └── GameFeedbackBanner.tsx  # minor — already references dealer_play phase, no logic change
│   └── DrillTable/
│       └── DrillTable.tsx    # REFACTOR — replace inline <span> with <Card>; add fan layout
├── engine/
│   └── gameState.ts          # ADDITIVE — new dealerDrawOne() + dealerShouldHit() exports
├── hooks/
│   └── useGameActions.ts     # REFACTOR — runDealerPlay becomes an iterating effect; dealer_play phase activated
├── store/
│   └── gameStore.ts          # NO CHANGE — dealer_play already declared
└── index.css                 # ADDITIVE — @keyframes for slide-in and deal-in animations
```

### Pattern 1: Shared `<Card>` Component

**What:** A single component renders all card faces and backs. All three current inline `<span>` rendering sites switch to it.

**Props interface:**
```typescript
// src/components/Card/Card.tsx
interface CardProps {
  rank: Rank;
  suit: Suit;
  faceDown?: boolean;       // true = show card back; triggers 3D flip when toggled false
  isNew?: boolean;          // true = play slide-in deal animation on mount
  positionKey?: number;     // positional index for React key (rank+suit not unique in 6-deck shoe)
  size?: 'sm' | 'md' | 'lg';  // responsive override; defaults to CSS clamp-based responsive
}
```

**Suit to unicode + color mapping:**
```typescript
const SUIT_GLYPH: Record<Suit, string> = {
  spades:   '♠',
  clubs:    '♣',
  hearts:   '♥',
  diamonds: '♦',
};
const IS_RED: Record<Suit, boolean> = {
  spades: false, clubs: false, hearts: true, diamonds: true,
};
```

Note: `card.ts` already uses `Suit = 'clubs' | 'diamonds' | 'hearts' | 'spades'` (word form, not symbol). The mapping above bridges word-to-glyph.

**React key strategy:** Current code uses array index `key={i}` or `key={j}` throughout (e.g., `DealerArea.tsx:26`, `PlayerArea.tsx:38`, `DrillTable.tsx:54`). This is correct for cards that don't reorder. A positional key `key={handIndex}-{cardIndex}` avoids key collisions across multiple rendered hands (split scenario) while keeping animation stability. Do NOT use `${card.rank}-${card.suit}` as the key — a 6-deck shoe can contain up to 24 copies of the same card.

### Pattern 2: 3D Hole-Card Flip

**What:** `<Card faceDown={!holeRevealed}>` toggles from back to face via CSS 3D transform.

**Implementation — the flip container pattern:**
```css
/* src/index.css */
.card-flip-container {
  perspective: 600px;
}
.card-flip-inner {
  position: relative;
  transform-style: preserve-3d;
  transition: transform 400ms ease-out;
}
.card-flip-inner.is-face-down {
  transform: rotateY(180deg);
}
.card-face,
.card-back {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden; /* Safari */
}
.card-back {
  transform: rotateY(180deg);
}
```

The `<Card>` component renders both face and back as children of `.card-flip-inner`. The `faceDown` prop toggles the `is-face-down` class on the inner div. When `faceDown` changes from `true` to `false` (hole reveal), the CSS transition fires automatically.

**Safari pitfalls (HIGH confidence — multiple sources):**
1. Any ancestor with `overflow: hidden`, `opacity < 1`, `filter`, or `will-change: transform` will **flatten the 3D context** — the flip renders flat. Check every ancestor up to `<App>`.
2. Both `-webkit-backface-visibility: hidden` AND `backface-visibility: hidden` must be set on both faces.
3. `transform-style: preserve-3d` must be on the direct parent of the two face elements, not a grandparent.
4. Tailwind's `overflow-hidden` on card containers (rounded corners) will break 3D. Use `border-radius` on the inner faces instead of the container when 3D flip is active.

### Pattern 3: Engine Refactor — Per-Card Dealer Draw

**Current shape (src/engine/gameState.ts line 264-284):**
`dealerPlay(state)` loops internally until dealer stands, returns final state. The hook calls it once synchronously.

**Target shape — two new exported functions:**

```typescript
// src/engine/gameState.ts — NEW EXPORTS (additive, dealerPlay stays for existing tests)

/** Returns true if dealer must draw another card (S17 rule) */
export function dealerShouldHit(state: GameState): boolean {
  const { total, isSoft } = calculateTotal(state.dealerHand.cards);
  // S17: stand on soft 17 (total >= 17 and not soft 17)
  return total < 17;
}

/** Deal exactly ONE card to the dealer hand. Does NOT resolve outcomes. */
export function dealerDrawOne(state: GameState): GameState {
  const { card, remainingShoe } = dealCard(state.shoe);
  return {
    ...state,
    shoe: remainingShoe,
    dealerHand: {
      ...state.dealerHand,
      cards: [...state.dealerHand.cards, card],
    },
  };
}
```

Existing `dealerPlay` at line 264 stays untouched. Existing tests continue to pass.

**Hook refactor target (src/hooks/useGameActions.ts):**

The current `runDealerPlay` (lines 31-44) calls `dealerPlay` synchronously. Replace with an iterating effect:

```typescript
// useGameActions.ts — new per-card dealer loop shape (conceptual)
// Called after dealer_reveal pause expires

function startDealerLoop(
  state: GameState,
  history: GameFeedback[],
  lastFb: GameFeedback | null,
): void {
  // Set phase to dealer_play immediately
  useGameStore.setState({ gamePhase: 'dealer_play', gameState: state });

  // Reveal hole card (dealerHoleCardRevealed is set true here)
  const revealedState: GameState = { ...state, dealerHoleCardRevealed: true };
  useGameStore.setState({ gameState: revealedState });

  scheduleNextDraw(revealedState, history, lastFb);
}

// timerRef: React.MutableRefObject<ReturnType<typeof setTimeout> | null>
// stored in hook closure via useRef — allows cancel on cleanup

function scheduleNextDraw(
  state: GameState,
  history: GameFeedback[],
  lastFb: GameFeedback | null,
): void {
  if (!dealerShouldHit(state)) {
    // Done — resolve outcomes
    const withOutcomes = resolveOutcomes(state);
    useGameStore.setState({
      gamePhase: 'outcome',
      gameState: withOutcomes,
      feedbackHistory: history,
      lastFeedback: lastFb,
    });
    return;
  }

  timerRef.current = setTimeout(() => {
    const next = dealerDrawOne(state);
    useGameStore.setState({ gameState: next });
    scheduleNextDraw(next, history, lastFb);
  }, DEALER_HIT_DELAY_MS); // 500-700ms range
}
```

**Cleanup:** `timerRef` must be a `useRef` stored at the hook level. On component unmount or mode switch, `clearTimeout(timerRef.current)` prevents the timer from firing into an unmounted component or stale state. The current code at line 123 already uses `setTimeout` — this is the same pattern, extended to a chain.

**Stale closure risk:** The `scheduleNextDraw` function is called recursively but captures `state` by closure from the prior render. Since `state` is passed as a parameter (not read from the store inside the callback), it is NOT stale — each callback receives the state that was current when it was scheduled. This is safe.

### Pattern 4: `dealer_play` GameModePhase Activation

**Current state:**
- Declared in `gameStore.ts` line 9: `| 'dealer_play'`
- Referenced (but always-falsy) in `GameFeedbackBanner.tsx` line 15: `'dealer_play'` is in `showPhases`
- Never set at runtime — `runDealerPlay` jumps directly from `dealer_reveal` to `outcome`

**New flow:**
1. `submitAction` → engine phase `dealer_turn` → set `gamePhase: 'dealer_reveal'` (same as now, line 118)
2. After 400ms pause (`DEALER_HIT_DELAY_MS` currently = 400) → call `startDealerLoop`
3. `startDealerLoop` sets `gamePhase: 'dealer_play'` immediately
4. Each `dealerDrawOne` call updates `gameState` (new card visible) while `gamePhase` stays `'dealer_play'`
5. When `dealerShouldHit` returns false → set `gamePhase: 'outcome'`

**Components that react to `dealer_play`:**
- `ActionButtons.tsx` (line 11): already renders disabled (not null) during `dealer_play` — no change needed
- `GameFeedbackBanner.tsx` (line 14): already shows during `dealer_play` — no change needed
- `DealerArea.tsx`: subscribes to `gameState` via `useGameStore` — will re-render automatically each time `gameState` updates with a new dealer card. No phase-specific logic needed in the component.
- `OutcomeBanner.tsx` (line 32): already hides during `dealer_play` (only renders for `outcome` and `natural`) — no change needed.

### Pattern 5: Fan / Overlapping Card Layout

**What:** Cards within a hand overlap at ~30-40% horizontal offset. Five cards remain compact.

**Implementation:** CSS negative left margin on cards after the first, with `z-index` increasing per card.

```css
/* Applied inside the <Card> container wrapper in PlayerArea / DrillTable */
.card-fan {
  display: flex;
  /* negative margin creates overlap */
}
.card-fan > * + * {
  margin-left: -30%;  /* adjust to taste, ~30-40% of card width */
  /* Each subsequent card sits slightly above previous */
}
/* z-index via inline style: z-index={index} on each <Card> wrapper */
```

**Active hand glow with fanned cards:**
The `scale(1.05)` on an active hand container works fine with fanned layout since transform applies to the container, not individual cards. The `z-index` stacking within the fan must be set so that later cards in the hand render on top (higher z-index) — this is already the natural DOM order if no explicit z-index is set. The active hand container itself needs a higher `z-index` than inactive hand containers when `scale(1.05)` would otherwise overlap inactive hands.

**Tailwind v4 glow ring syntax (verified):**
```html
<!-- Active hand container -->
<div class="ring-2 ring-amber-400 ring-offset-2 scale-105 transition-transform duration-300
            motion-reduce:scale-100 motion-reduce:ring-0">
```

Note: Tailwind v4 `ring-*` uses CSS custom properties (`--tw-ring-shadow`, `--tw-ring-color`). Syntax is identical to v3 for basic usage. `ring-offset-*` confirmed available. No breaking syntax changes for the `ring-2 ring-{color}` pattern.

### Pattern 6: Deal-In Slide Animation

**What:** Each card "flies in" from a logical deck position (top-right of dealer area) when it mounts.

**Deck position representation:** A virtual coordinate (CSS `@keyframes` with a fixed `translate` starting point), NOT a DOM element or portal. This avoids the complexity of measuring DOM positions or using `layoutId`. The "deck" is a conceptual off-screen-right point.

**CSS approach:**
```css
@keyframes card-deal-in {
  from {
    transform: translate(60px, -40px) rotate(5deg);
    opacity: 0;
  }
  to {
    transform: translate(0, 0) rotate(0deg);
    opacity: 1;
  }
}

.card-deal-in {
  animation: card-deal-in 200ms ease-out forwards;
}
```

**Stagger:** The `isNew` prop on `<Card>` triggers the animation class. The `~150ms` stagger between cards is handled in the component that renders the hand — each card's `animation-delay` is set as `(cardIndex * 150)ms` via inline style.

```tsx
// In DealerArea / PlayerArea render:
<Card
  rank={card.rank}
  suit={card.suit}
  isNew={isNewlyDealt}
  style={{ animationDelay: `${index * 150}ms` }}
/>
```

**"isNew" detection:** A card is "new" if it was not present in the previous render. Track via `useRef` storing the previous card count per hand. When `cards.length > prevCount`, the newly added cards get `isNew=true`.

**Framer Motion `layoutId` alternative:** Would allow true DOM-position-to-DOM-position animation (if there were a visual deck element to animate from). Since Phase 5 does not include a rendered deck pile, `layoutId` provides no benefit here. The CSS keyframe approach is simpler and sufficient.

### Pattern 7: OutcomeBanner Slide-In on Mount

**What:** Banner slides up from below with slight scale when mounting at `gamePhase === 'outcome'`.

**CSS approach (simplest — animate on mount only):**
```css
@keyframes banner-slide-in {
  from {
    transform: translateY(16px) scale(0.97);
    opacity: 0;
  }
  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}

.banner-slide-in {
  animation: banner-slide-in 300ms ease-out forwards;
}
```

The `OutcomeBanner` already conditionally renders (`if (gamePhase !== 'outcome' && gamePhase !== 'natural') return null`). When it mounts, the CSS animation fires automatically — no JS required. The class is always on the element; it only animates once per mount because `forwards` fill mode + no iteration count means it plays once.

**Exit animation:** CONTEXT.md does not require an exit (slide-out) animation. If needed later, Framer Motion `AnimatePresence` would be the right tool. For now, instant unmount (current behavior) is acceptable.

### Pattern 8: Button Hover / Press Feedback

**Tailwind v4 utilities — no custom CSS needed:**
```html
<button class="
  transition-all duration-150 ease-out
  hover:scale-105 hover:shadow-md
  active:scale-95 active:shadow-sm
  disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none
  motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100
">
```

The `active:scale-95` class handles press-down feedback (Tailwind v4 confirmed via docs). `pointer-events-none` on disabled prevents hover flicker. `motion-reduce:` variants suppress the transform for accessibility.

### Pattern 9: `prefers-reduced-motion` Integration

**Recommended: CSS-first with Tailwind variants + one JS hook for setTimeout pacing.**

Two integration points:

**1. CSS animations / transitions** (Tailwind `motion-reduce:` variant):
Apply `motion-reduce:` prefix to disable or minimize every animation class:
```html
class="card-deal-in motion-reduce:animate-none"
class="transition-transform motion-reduce:transition-none"
```
Or globally in `src/index.css`:
```css
@media (prefers-reduced-motion: reduce) {
  .card-deal-in, .banner-slide-in {
    animation: none;
  }
  .card-flip-inner {
    transition: none;
  }
}
```

**2. JS setTimeout pacing** (dealer draw interval):
The ~500-700ms dealer draw delay should collapse to ~0ms when reduced motion is preferred. Use a single `matchMedia` check at the top of `useGameActions.ts`:
```typescript
const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// In scheduleNextDraw:
const delay = prefersReducedMotion() ? 0 : DEALER_HIT_DELAY_MS;
setTimeout(() => { ... }, delay);
```

Do NOT use a React hook for this — `useGameActions` is a regular module-level function, and reading `matchMedia` at call time (not render time) is correct. The value is read fresh each time a dealer draw is scheduled, respecting OS-level setting changes mid-session.

### Anti-Patterns to Avoid

- **`overflow: hidden` on 3D flip container:** Breaks `transform-style: preserve-3d`. Use `border-radius` on the face elements directly, not the container.
- **`key={rank + suit}` for cards:** Non-unique in a 6-deck shoe (e.g., two `A♠` can exist). Use positional keys.
- **Setting `gamePhase` to `dealer_play` without cancelling stale timeouts:** If the user clicks "Next Hand" while the dealer loop is still running (should be impossible with current UI — buttons are hidden — but mode switch is possible), the old `setTimeout` chain must be cancelled. Use `clearTimeout(timerRef.current)` in the cleanup path for `dealNext()`.
- **Animating `opacity` only for hole-card reveal instead of 3D flip:** The CONTEXT.md locks to `rotateY` 3D flip. Opacity fade is NOT the required implementation.
- **Using `animation-delay` with negative values to skip past first frame:** For the stagger, use positive delays only. Negative delays play from mid-animation, which causes cards to appear already mid-flight.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| CSS 3D flip toggle | Custom React spring interpolation | CSS `transform: rotateY` + `transition` | Browser GPU-composited, zero JS overhead |
| `prefers-reduced-motion` detection | Custom React context | CSS `motion-reduce:` variant + `matchMedia()` at call site | CSS handles 90% of cases; `matchMedia` handles the remaining JS timing case |
| Card uniqueness tracking | Hash/equality check on card objects | Positional index key (handIndex + cardIndex) | Simple, stable, correct for ordered sequences |
| Animated banner enter/exit | Framer Motion `AnimatePresence` | CSS `@keyframes` on mount | Exit animation is not required; enter-only is trivially CSS |

---

## Common Pitfalls

### Pitfall 1: 3D Context Flattened by Ancestor `overflow: hidden`

**What goes wrong:** Card flip renders as a flat 2D opacity cross-fade instead of a 3D rotation.
**Why it happens:** Any ancestor with `overflow: hidden` (or `opacity`, `filter`, `will-change: transform`) sets a new stacking context that flattens `transform-style: preserve-3d`.
**How to avoid:** Do NOT put `overflow: hidden` on the `.card-flip-container` or any ancestor. Use `border-radius` on the `.card-face` and `.card-back` elements themselves (not the container) to get rounded corners without breaking the 3D context.
**Warning signs:** Flip appears as a quick flash or simple opacity change rather than a smooth rotation.

### Pitfall 2: Stale `setTimeout` Firing After Component Unmount / Mode Switch

**What goes wrong:** User switches from Game mode to Drill mode while dealer is drawing. Stale `setTimeout` fires and calls `useGameStore.setState` with dealer state, corrupting the drill store or causing React warnings about updates on unmounted components.
**Why it happens:** `setTimeout` callbacks are not automatically cancelled when the component unmounts or when the mode changes. The current code (`useGameActions.ts` line 123) already has ONE `setTimeout` — Phase 5 extends this to a chain.
**How to avoid:** Store the timeout ID in a `useRef` at the `useGameActions` hook level. In `dealNext()`, before starting a new hand, call `clearTimeout(timerRef.current)`. If mode switch bypasses `dealNext`, the `App.tsx` mode-change effect (line 49-57) should also trigger cleanup.
**Warning signs:** React DevTools shows state updates after a mode switch; dealer cards appear briefly in drill mode.

### Pitfall 3: Fan Layout Breaking at Narrow Mobile Widths

**What goes wrong:** A 5-card hand with 30-40% negative margin overlap still overflows the container on narrow screens (< 375px).
**Why it happens:** Total rendered width of a fanned hand = `cardWidth + (n-1) * (cardWidth * 0.65)`. With 5 cards and, say, 64px cards: ~64 + 4 * 41.6 = 230px. This fits on most phones. But with larger card sizes (desktop), the fan can overflow.
**How to avoid:** Cap card width responsively. Use Tailwind responsive prefixes: `w-10 sm:w-14 md:w-16` for the card. Test at 375px viewport. Consider reducing overlap percentage (`-20%` instead of `-30%`) for hands with 4+ cards.
**Warning signs:** Horizontal scroll bar appears on mobile; cards clip outside their parent container.

### Pitfall 4: Deal-In Animation Replays on Re-render

**What goes wrong:** Every time the component re-renders (e.g., phase change, feedback update), all cards animate in again.
**Why it happens:** The `isNew` prop is derived from current state at render time and set to `true` for all cards.
**How to avoid:** Track "previously rendered card count" per hand in a `useRef`. Only cards added since the last render are `isNew`. Cards that existed before are not. A `useRef<Map<string, number>>` keyed by hand identity (e.g., `activeHandIndex` or a hand ID) works.
**Warning signs:** Cards visibly fly in every time any state changes (phase transitions, feedback updates).

### Pitfall 5: Safari `-webkit-backface-visibility` Missing

**What goes wrong:** Card back remains visible through the face on Safari, or the flip is choppy/double-sided.
**How to avoid:** Always include both prefixed and unprefixed versions on both `.card-face` and `.card-back`.
**Warning signs:** Works in Chrome/Firefox but not Safari.

### Pitfall 6: Tailwind v4 `ring-*` + `scale-*` on Same Element With Conflicting Stacking

**What goes wrong:** Active hand ring is hidden behind inactive hand cards due to z-index ordering in the fanned layout.
**Why it happens:** `scale(1.05)` on the active hand container creates a new stacking context. If inactive hand containers are later in DOM order and have a higher natural z-index, their cards overlap the scaled active hand's ring.
**How to avoid:** Give the active hand container an explicit `z-index` higher than inactive hands (e.g., `z-10` for active, `z-0` for inactive via Tailwind).

---

## Code Examples

Verified patterns from codebase analysis and browser-standard CSS:

### Card Suit Color Mapping (bridges card.ts word-form suits to unicode glyphs)

```typescript
// src/components/Card/Card.tsx
import type { Suit, Rank } from '../../engine/card';

const SUIT_GLYPH: Record<Suit, string> = {
  spades: '♠', clubs: '♣', hearts: '♥', diamonds: '♦',
};
const SUIT_COLOR: Record<Suit, string> = {
  spades: 'text-gray-900', clubs: 'text-gray-900',
  hearts: 'text-red-600',  diamonds: 'text-red-600',
};
```

### Tailwind v4 Ring on Active Hand (verified syntax)

```html
<!-- PlayerArea.tsx — active hand wrapper -->
<div class="ring-2 ring-amber-400 ring-offset-2 ring-offset-gray-50 
            scale-105 z-10 transition-all duration-300
            motion-reduce:scale-100 motion-reduce:ring-0">
```

### Engine: dealerDrawOne (additive to gameState.ts)

```typescript
// src/engine/gameState.ts — add after existing dealerPlay function

export function dealerShouldHit(state: GameState): boolean {
  const { total } = calculateTotal(state.dealerHand.cards);
  return total < 17;
}

export function dealerDrawOne(state: GameState): GameState {
  const { card, remainingShoe } = dealCard(state.shoe);
  return {
    ...state,
    shoe: remainingShoe,
    dealerHand: {
      ...state.dealerHand,
      cards: [...state.dealerHand.cards, card],
    },
  };
}
```

### Cancellable Dealer Timer in useGameActions

```typescript
// src/hooks/useGameActions.ts — conceptual shape
import { useRef } from 'react';

export function useGameActions() {
  const dealerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cancelDealerTimer() {
    if (dealerTimerRef.current !== null) {
      clearTimeout(dealerTimerRef.current);
      dealerTimerRef.current = null;
    }
  }

  function dealNext() {
    cancelDealerTimer();  // cancel any running dealer sequence
    // ... existing dealNext logic
  }

  // ... submitAction calls startDealerLoop which uses dealerTimerRef
}
```

### prefers-reduced-motion JS Check

```typescript
// src/hooks/useGameActions.ts
const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const DEALER_HIT_DELAY_MS = 600;

// In scheduleNextDraw:
const delay = prefersReducedMotion() ? 0 : DEALER_HIT_DELAY_MS;
```

---

## Component Surface Map (Complete)

| File | Change Type | What Changes |
|------|-------------|--------------|
| `src/components/Card/Card.tsx` | **NEW** | Shared card face/back component |
| `src/components/GameTable/DealerArea.tsx` | Refactor | Replace `<span>` (lines 26-52) with `<Card>`; pass `faceDown={!holeRevealed}` to hole card; add deal-in stagger |
| `src/components/GameTable/PlayerArea.tsx` | Refactor | Replace `<span>` (lines 37-40) with `<Card>`; fan layout; glow ring on active hand (replace `border-2 border-blue-500` at line 26) |
| `src/components/GameTable/ActionButtons.tsx` | Polish | Add hover/press/disabled Tailwind classes |
| `src/components/GameTable/OutcomeBanner.tsx` | Polish | Add `banner-slide-in` CSS class; add outcome ring color on player hand cards |
| `src/components/GameTable/GameFeedbackBanner.tsx` | No change | Already shows during `dealer_play` |
| `src/components/GameTable/GameTable.tsx` | No change | No layout changes required |
| `src/components/DrillTable/DrillTable.tsx` | Refactor | Replace `<span>` (lines 44-46 and 55-60) with `<Card>`; fan layout |
| `src/engine/gameState.ts` | Additive | Add `dealerDrawOne` + `dealerShouldHit`; existing `dealerPlay` stays |
| `src/hooks/useGameActions.ts` | Refactor | `runDealerPlay` → iterating effect; `useRef` timer; `dealer_play` phase activated |
| `src/store/gameStore.ts` | No change | `dealer_play` already declared |
| `src/index.css` | Additive | `@keyframes` for deal-in and banner-slide-in; 3D flip CSS classes |

---

## Animation Library Recommendation

**Recommendation: Pure CSS + Tailwind `motion-safe:`/`motion-reduce:` variants. Zero new dependencies.**

**Reasoning:**

| Animation | Pure CSS feasible? | Needs Framer Motion? |
|-----------|-------------------|----------------------|
| Deal-in slide from deck position | Yes — `@keyframes` with `translate` start + `animation-delay` stagger | No — `layoutId` only needed for DOM-to-DOM moves; deck is virtual |
| 3D hole-card flip | Yes — `rotateY` + `preserve-3d` + CSS transition | No |
| OutcomeBanner slide-in on mount | Yes — `@keyframes` on mount | No — exit animation not required |
| Button hover/press/disabled | Yes — Tailwind `hover:scale` + `active:scale` + `disabled:` | No |
| Active hand glow ring | Yes — Tailwind `ring-*` + `scale-*` + `transition-all` | No |

The only scenario where Framer Motion becomes worthwhile is:
1. **Exit animations** (`AnimatePresence`): OutcomeBanner needs to animate OUT. CONTEXT.md does not require this.
2. **True shared-element card transitions** (`layoutId`): Card element moves from deck DOM node to hand DOM node. There is no deck DOM node in this design.

**Bundle cost avoided:** ~34 KB gzipped (`motion` component) or ~15 KB (`LazyMotion + domAnimation`). For a ~10-component SPA with no other animation library, this is a significant relative cost.

**React Spring:** Even less justified. Physics-based springs shine for drag, momentum, and spring curves. None of Phase 5's animations need physics.

**If `motion-reduce:` variants in Tailwind v4 prove insufficient** for any edge case, the correct path is to add a global `@media (prefers-reduced-motion: reduce)` rule in `src/index.css`, not to add a library.

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| `framer-motion` npm package | `motion` npm package (rebranded ~2024) | If Motion is ever added, import from `motion/react` not `framer-motion` |
| Tailwind v3 `tailwind.config.js` for custom animations | Tailwind v4 `@theme` block in CSS + `@keyframes` directly in CSS | Confirmed: define keyframes in `src/index.css` alongside `@import "tailwindcss"` |
| `ring-offset-*` in v3 | `ring-offset-*` still works in v4 | No syntax breaking change for ring utilities |

---

## Open Questions

1. **`prefers-reduced-motion` + dealer timer: mode switch race condition**
   - What we know: `dealNext()` cancels the timer; mode switch calls `dealNext()` (App.tsx line 51-56 checks if mode is `drill` and calls `dealerActions.dealNext()`... but gameMode's `dealNext` is only called by `GameTable`. A mode switch from game→drill does NOT call `cancelDealerTimer()`.
   - What's unclear: Is there a code path where the user switches modes while the dealer loop is running, and nothing cancels the game-mode timer?
   - Recommendation: Add `cancelDealerTimer()` call to the mode-switch effect in `App.tsx`, or expose it from `useGameActions`. Alternatively, check `useGameStore.getState().gamePhase` at the top of each timer callback and no-op if phase is no longer `dealer_play`.

2. **Card component size for StrategyChart cells**
   - What we know: `StrategyChart` renders its own cell contents (not cards). Phase 5 does not mandate changing the chart.
   - What's unclear: Whether the chart cells use the same card-like styling and should be visually consistent with new `<Card>` component.
   - Recommendation: Leave StrategyChart unchanged per CONTEXT.md (chart redesign deferred).

---

## Sources

### Primary (HIGH confidence — direct codebase analysis)
- `src/engine/gameState.ts` — `dealerPlay` function lines 264-284; `GamePhase` type line 14
- `src/store/gameStore.ts` — `GameModePhase` union lines 5-12; `dealer_play` already declared
- `src/hooks/useGameActions.ts` — `runDealerPlay` lines 31-44; existing `setTimeout` line 123
- `src/components/GameTable/DealerArea.tsx` — inline `<span>` card rendering lines 22-54
- `src/components/GameTable/PlayerArea.tsx` — inline `<span>` rendering lines 37-40; active hand border line 26
- `src/components/DrillTable/DrillTable.tsx` — inline `<span>` rendering lines 44-46, 55-60
- `src/engine/card.ts` — `Suit` type (word form) line 1; `Rank` type lines 3-17
- `package.json` — confirmed: no animation library installed; React 19, Tailwind v4, Vite 8

### Secondary (MEDIUM confidence — official docs / web verified)
- [Tailwind CSS ring-width docs](https://tailwindcss.com/docs/ring-width) — v4 ring syntax confirmed, same as v3 for basic usage
- [Tailwind CSS motion-safe variant](https://tailwindcss.com/docs/hover-focus-and-other-states) — `motion-safe:` and `motion-reduce:` confirmed available in v4
- [Motion bundle size guide](https://motion.dev/docs/react-reduce-bundle-size) — package is now `motion` (import from `motion/react`); base `motion` component ~34 KB; `LazyMotion + domAnimation` ~15 KB
- CSS 3D flip standard pattern — multiple authoritative sources (CSS-Tricks, DeSandro); Safari `-webkit-backface-visibility` requirement confirmed

### Tertiary (LOW confidence — web search, not cross-verified)
- Dealer timer stale closure risk — general React pattern, well-documented; React 19.2 adds `useEffectEvent` as future solution but not required here

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — codebase read directly; no new deps confirmed
- Architecture: HIGH — component surface fully mapped; engine refactor shape derived from existing code
- Pitfalls: HIGH for CSS 3D/Safari (multiple official sources); MEDIUM for fan layout overflow edge cases (logical derivation)
- Animation library recommendation: HIGH — requirements mapped exhaustively to capabilities; no Framer Motion features required

**Research date:** 2026-04-29
**Valid until:** 2026-09-29 (CSS/Tailwind stable; React 19 stable)

## RESEARCH COMPLETE
