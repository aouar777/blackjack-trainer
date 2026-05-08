---
phase: quick-1-per-hand-stacked-chip-visual-persist-las
plan: 1
type: execute
wave: 1
depends_on: []
files_modified:
  - src/store/bankrollStore.ts
  - src/hooks/useBankrollActions.ts
  - src/components/BetArea/BetPicker.tsx
  - src/components/ChipStack/ChipStack.tsx
  - src/components/GameTable/PlayerArea.tsx
  - src/components/GameTable/OutcomeBanner.tsx
  - src/store/__tests__/bankrollStore.test.ts
  - src/components/__tests__/ChipStack.test.tsx
autonomous: true
requirements:
  - QUICK-CHIP-STACK
  - QUICK-PERSIST-LAST-BET
must_haves:
  truths:
    - "User sees a stacked-chip visual next to each active player hand showing that hand's bet amount"
    - "User sees the same stacked-chip visual on each row of OutcomeBanner showing what they bet on the resolved hand"
    - "After completing a hand, the user's last bet is remembered and pre-selected on the next BetPicker"
    - "After page refresh, the user's last bet is remembered and pre-selected on BetPicker"
    - "If lastBet > current bankroll, BetPicker pre-selects the largest chip denomination that fits, falling back to minBet if none fit"
    - "Drill mode is visually unchanged (no chip stacks rendered there)"
    - "All 188 existing tests still pass"
  artifacts:
    - path: "src/components/ChipStack/ChipStack.tsx"
      provides: "Presentational stacked-chip visual with dollar total"
      exports: ["ChipStack"]
    - path: "src/store/bankrollStore.ts"
      provides: "lastBet field, persisted alongside bankroll + settings"
      contains: "lastBet"
    - path: "src/hooks/useBankrollActions.ts"
      provides: "placeBet writes lastBet; new clampBetToBankroll helper exported"
      contains: "clampBetToBankroll"
  key_links:
    - from: "src/hooks/useBankrollActions.ts"
      to: "src/store/bankrollStore.ts"
      via: "placeBet writes lastBet on every successful bet"
      pattern: "lastBet"
    - from: "src/components/BetArea/BetPicker.tsx"
      to: "src/store/bankrollStore.ts"
      via: "useBankrollStore((s) => s.lastBet) field selector + clampBetToBankroll on init"
      pattern: "lastBet"
    - from: "src/components/GameTable/PlayerArea.tsx"
      to: "src/components/ChipStack/ChipStack.tsx"
      via: "renders <ChipStack amount={handBets[i]} /> per active hand"
      pattern: "ChipStack"
    - from: "src/components/GameTable/OutcomeBanner.tsx"
      to: "src/components/ChipStack/ChipStack.tsx"
      via: "renders <ChipStack amount={handBets[i]} /> per resolved hand row"
      pattern: "ChipStack"
---

<objective>
Add a stacked-chip visual showing each hand's bet amount next to active player hands and on outcome rows, and persist `lastBet` so the player's most recent wager is pre-selected on the next deal (clamped to current bankroll on restore).

Purpose: Players currently lose track of which bet went on which split hand, and have to re-pick their bet from scratch every hand — both are friction. A small stacked-chip visual gives at-a-glance bet recognition (poker-table feel), and remembering the last bet across hands and refreshes makes the "deal again with same bet" flow effortless.

Output:
- `lastBet` field in bankrollStore, persisted to localStorage alongside `bankroll` and `settings`
- `ChipStack` presentational component showing a small vertical stack of chip circles + dollar total
- ChipStack rendered per active hand in `PlayerArea` and per resolved hand row in `OutcomeBanner`
- BetPicker initializes its `selectedAmount` from clamped `lastBet` instead of the first-affordable-denomination default
</objective>

<execution_context>
@C:/Users/maxim/.claude/get-shit-done/workflows/execute-plan.md
@C:/Users/maxim/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md

@src/store/bankrollStore.ts
@src/hooks/useBankrollActions.ts
@src/components/BetArea/BetPicker.tsx
@src/components/BetArea/BetArea.tsx
@src/components/BankrollChip/BankrollChip.tsx
@src/components/GameTable/PlayerArea.tsx
@src/components/GameTable/OutcomeBanner.tsx
@src/components/Settings/SettingsPanel.tsx
@src/components/GameTable/GameTable.tsx
@src/store/__tests__/bankrollStore.test.ts
@src/components/__tests__/BetPicker.test.tsx

<interfaces>
<!-- Current bankrollStore shape (src/store/bankrollStore.ts) -->
```typescript
export interface BankrollSettings {
  startingBankroll: number
  minBet: number
  maxBet: number
  chipDenominations: number[]
}

export interface BankrollStore {
  bankroll: number
  currentBet: number | null
  handBets: number[]
  settings: BankrollSettings
  // ADD: lastBet: number | null  (persisted)
}
```

<!-- Persistence subscriber currently writes ONLY { bankroll, settings }.
     This task ADDS lastBet to the persisted payload. -->

<!-- BankrollSettings.chipDenominations is sorted ascending (sort enforced by SettingsPanel.handleChipDenomsBlur).
     "Largest affordable chip" on restore = highest denomination ≤ bankroll AND ≤ maxBet. -->

<!-- Active project conventions (locked, do NOT violate):
     1. All useStore selectors are field selectors: useStore((s) => s.field).
        Never destructure useStore() identity selector. (Plan 04-04 regression.)
     2. All useStore hooks called above any conditional `return null`.
        Hook count must be stable across renders. (Plan 04-04 regression.)
     3. Component tests use react-dom/server `renderToStaticMarkup` only.
        @testing-library/react is NOT installed. Zero new npm dependencies.
     4. Money is whole-dollar integers (Math.round on input). -->

<!-- ChipStack is purely presentational — accepts `amount: number` prop, reads NO store. -->
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add lastBet to bankrollStore + clampBetToBankroll helper, with tests</name>
  <files>
    src/store/bankrollStore.ts
    src/hooks/useBankrollActions.ts
    src/store/__tests__/bankrollStore.test.ts
  </files>
  <action>
**Goal:** Persist a `lastBet` field on bankrollStore, write it from `placeBet`, and expose a pure `clampBetToBankroll` helper that BetPicker (Task 2) will call to seed its initial selectedAmount.

**1. Update `src/store/bankrollStore.ts`:**

a. Extend `BankrollStore` interface to add `lastBet: number | null`.

b. Update `loadFromStorage` to include `lastBet` in the persisted payload type:
```ts
function loadFromStorage(): Partial<{ bankroll: number; lastBet: number; settings: BankrollSettings }> {
  // ...same body, parse JSON now also includes lastBet
}
```

c. Update `buildInitialState()` so the returned state includes `lastBet: saved.lastBet ?? null`. Keep `currentBet: null` and `handBets: []` (still transient).

d. Update the persistence subscriber to include `lastBet`:
```ts
const toSave = { bankroll: state.bankroll, lastBet: state.lastBet, settings: state.settings }
```
Continue to NOT persist `currentBet` or `handBets` (they remain transient; this is a locked Plan 04-01 decision).

**2. Update `src/hooks/useBankrollActions.ts`:**

a. Modify `placeBet(amount: number)`:
   - After computing `safe` (the final clamped amount), update setState to also write `lastBet: safe`:
     `useBankrollStore.setState({ currentBet: safe, lastBet: safe })`
   - This guarantees: every time the user successfully picks a bet and clicks Deal, that exact amount becomes the lastBet for next time.

b. Modify `resetBankroll()`:
   - Also clear `lastBet: null` so a full reset returns the user to a clean slate.
   - New body: `useBankrollStore.setState({ bankroll: settings.startingBankroll, currentBet: null, handBets: [], lastBet: null })`

c. Add and EXPORT a new pure helper at module top-level (above `useBankrollActions`):
```ts
/**
 * Returns the bet amount BetPicker should pre-select on mount.
 * - If lastBet exists and is affordable (lastBet <= bankroll, lastBet >= minBet, lastBet <= maxBet) → return lastBet
 * - Else if lastBet exists but exceeds bankroll → return the LARGEST chipDenomination that is ≤ bankroll AND ≤ maxBet AND ≥ minBet
 * - Else fall back to minBet (if affordable) or the smallest chipDenomination that is ≤ bankroll
 * - If bankroll < minBet → return minBet (BetArea handles BustScreen separately, so this branch is harmless)
 *
 * chipDenominations is assumed sorted ascending (enforced by SettingsPanel).
 */
export function clampBetToBankroll(
  lastBet: number | null,
  bankroll: number,
  settings: BankrollSettings,
): number {
  const { minBet, maxBet, chipDenominations } = settings

  // Path 1: lastBet exists and is fully affordable → use it as-is
  if (lastBet != null && lastBet >= minBet && lastBet <= maxBet && lastBet <= bankroll) {
    return lastBet
  }

  // Path 2: lastBet exists but exceeds bankroll/maxBet → largest affordable chip denomination
  // Iterate descending: chipDenominations is ascending, so reverse-scan
  if (lastBet != null) {
    for (let i = chipDenominations.length - 1; i >= 0; i--) {
      const d = chipDenominations[i]
      if (d <= bankroll && d <= maxBet && d >= minBet) {
        return d
      }
    }
  }

  // Path 3: no lastBet (first ever, or post-reset) → preserve current default behavior
  // (first chip denom that fits, else minBet)
  const firstFit = chipDenominations.find((d) => d <= bankroll && d <= maxBet && d >= minBet)
  return firstFit ?? minBet
}
```

This is a pure helper — easy to unit test without React.

**3. Add tests to `src/store/__tests__/bankrollStore.test.ts`:**

Add a new `describe('lastBet persistence', ...)` block at the bottom of the file with these cases (use the same `vi.stubGlobal('window', {})` + `vi.resetModules()` pattern as existing tests):

a. `'defaults lastBet to null when localStorage is empty'` — fresh import, expect `state.lastBet` toBe(null).
b. `'hydrates lastBet from localStorage'` — set storage with `{ bankroll: 500, lastBet: 25, settings: {...} }`, import store, expect `state.lastBet` toBe(25).
c. `'persists lastBet changes to localStorage'` — import, `useBankrollStore.setState({ lastBet: 50 })`, parse storage, expect `parsed.lastBet` toBe(50).
d. `'clears lastBet on null write'` — import, setState lastBet:50 then lastBet:null, expect `parsed.lastBet` toBe(null).

Add a new test file or new describe block IN `bankrollStore.test.ts` for `clampBetToBankroll` (it's exported from useBankrollActions but lives in that hook module — import it from there). Cases:

```ts
import { clampBetToBankroll } from '../../hooks/useBankrollActions'

describe('clampBetToBankroll', () => {
  const settings = {
    startingBankroll: 1000,
    minBet: 5,
    maxBet: 500,
    chipDenominations: [5, 25, 100, 500],
  }

  it('returns lastBet when it is affordable', () => {
    expect(clampBetToBankroll(50, 1000, settings)).toBe(50)
  })

  it('returns largest affordable chip when lastBet exceeds bankroll', () => {
    // lastBet=200, bankroll=80 → largest chip ≤ 80 and ≤ maxBet AND ≥ minBet = 25
    expect(clampBetToBankroll(200, 80, settings)).toBe(25)
  })

  it('returns minBet when no chip denomination fits but minBet does', () => {
    // lastBet=200, bankroll=10, denoms=[25,100,500], minBet=5 → no denom ≤ 10 → fall through to firstFit logic
    // But Path 2 returns immediately if lastBet exists; if no denom fits, we'd want minBet
    // This case requires Path 2 to fall through when nothing fits.
    // Verify implementation falls through to Path 3 when Path 2 finds nothing.
    const tightSettings = { ...settings, chipDenominations: [25, 100, 500] }
    // When lastBet=200 and bankroll=10: Path 1 fails (200>10), Path 2 finds no denom, must fall to Path 3
    // Path 3: firstFit on [25,100,500] with bankroll=10 → undefined → minBet=5
    expect(clampBetToBankroll(200, 10, tightSettings)).toBe(5)
  })

  it('returns minBet when lastBet is null and no chip denomination fits', () => {
    const tightSettings = { ...settings, chipDenominations: [25, 100, 500] }
    expect(clampBetToBankroll(null, 10, tightSettings)).toBe(5)
  })

  it('returns first affordable chip when lastBet is null (preserves prior default behavior)', () => {
    expect(clampBetToBankroll(null, 1000, settings)).toBe(5) // first chip in [5,25,100,500] that fits
  })

  it('returns minBet when lastBet exists but is below minBet (e.g. settings.minBet was raised)', () => {
    // lastBet=2 (stale), minBet now 5 → Path 1 fails (2<5), Path 2 looks for largest affordable chip → 500 fits at bankroll 1000
    // Per spec: when lastBet is unaffordable due to minBet violation, treat like exceeds-bankroll case → largest chip
    // The implementation above triggers Path 2 (lastBet != null), returning largest chip = 500.
    expect(clampBetToBankroll(2, 1000, settings)).toBe(500)
  })
})
```

**IMPORTANT:** The Path 2 branch must FALL THROUGH to Path 3 if no chip fits — adjust the implementation if needed so the third test case above passes. Concretely: if the descending-scan loop finishes without returning, do NOT return early — continue to Path 3.

Re-verify: the implementation snippet above already does this (the `for` loop doesn't return on no-match; control flows to the `firstFit` line below). Good.

**Why no @testing-library/react:** clampBetToBankroll is pure — testing it via direct import requires no DOM rendering. This matches the validateBet pattern in BetPicker.test.tsx.

**Anti-pattern guards:**
- Do NOT add `lastBet` to the BankrollStore interface in any other order — keep it adjacent to `currentBet`/`handBets` for readability.
- Do NOT modify `creditOutcomes` to write `lastBet` — `placeBet` is the single source. (creditOutcomes already clears currentBet/handBets; lastBet stays untouched so the next BetPicker mount sees it.)
- Do NOT change the existing tests in bankrollStore.test.ts — only ADD new describe blocks.
  </action>
  <verify>
    <automated>npx vitest run src/store/__tests__/bankrollStore.test.ts src/hooks/__tests__/useBankrollActions.test.ts src/hooks/__tests__/useBankrollActions.bankroll.test.ts</automated>
  </verify>
  <done>
- `BankrollStore` has `lastBet: number | null`
- `placeBet` writes `lastBet` alongside `currentBet`
- `resetBankroll` clears `lastBet` to null
- `clampBetToBankroll` exported from `useBankrollActions.ts`, has unit tests covering all 3 paths
- localStorage persistence includes `lastBet` (verified by new tests)
- All existing 188 tests still pass (no regressions in useBankrollActions.test.ts or useBankrollActions.bankroll.test.ts)
  </done>
</task>

<task type="auto">
  <name>Task 2: ChipStack component + integration into BetPicker, PlayerArea, OutcomeBanner</name>
  <files>
    src/components/ChipStack/ChipStack.tsx
    src/components/__tests__/ChipStack.test.tsx
    src/components/BetArea/BetPicker.tsx
    src/components/GameTable/PlayerArea.tsx
    src/components/GameTable/OutcomeBanner.tsx
  </files>
  <action>
**Goal:** Create a presentational `ChipStack` component and render it in three places: BetPicker reads `lastBet` for its initial selection (no ChipStack render here, just lastBet wiring), PlayerArea renders one ChipStack per active hand, OutcomeBanner renders one per resolved hand row.

**1. Create `src/components/ChipStack/ChipStack.tsx`:**

A purely presentational component. Reads NO store. Reads NO context. Accepts a single `amount: number` prop.

Visual spec (locked design):
- Small vertical stack of 3 chip circles (decorative — not denomination-accurate; just a poker-stack feel)
- Each chip is a colored circle with a thin border, ~14-16px diameter, slightly overlapping vertically (offset ~4-5px so they look stacked)
- Dollar total displayed beside or below the stack: `$N` formatted with `toLocaleString('en-US')` for thousands separators (matches BankrollChip)
- Use Tailwind classes only (no new CSS files)
- Dim chip colors slightly varied for stack-depth illusion (e.g., 3 different gray/blue shades, OR alternate red/blue/green poker-chip vibe — pick one consistent palette)
- Compact footprint — fits inside hand cards and OutcomeBanner rows without breaking layout
- `motion-reduce:` no animation needed (it's static)
- `aria-label={`Bet $${amount}`}` for screen readers
- If `amount === 0` → render nothing (return null) so split-bet edge cases don't show empty stacks

Skeleton:
```tsx
interface ChipStackProps {
  amount: number
  className?: string
}

export function ChipStack({ amount, className = '' }: ChipStackProps) {
  if (amount === 0) return null
  return (
    <div
      className={`inline-flex items-center gap-2 ${className}`}
      aria-label={`Bet $${amount}`}
    >
      {/* Stacked chips visual: 3 overlapping circles */}
      <div className="relative w-4 h-6 flex-shrink-0">
        <span className="absolute left-0 bottom-0 w-4 h-4 rounded-full bg-red-500 border border-red-700 shadow-sm" />
        <span className="absolute left-0 bottom-1 w-4 h-4 rounded-full bg-blue-500 border border-blue-700 shadow-sm" />
        <span className="absolute left-0 bottom-2 w-4 h-4 rounded-full bg-amber-400 border border-amber-600 shadow-sm" />
      </div>
      <span className="text-sm font-semibold text-gray-800">
        ${amount.toLocaleString('en-US')}
      </span>
    </div>
  )
}
```

Tweak class values for visual polish — exact stacking offsets / colors are designer's discretion within the locked "stacked vertical chips with dollar total visible" spec.

**2. Add `src/components/__tests__/ChipStack.test.tsx`:**

Use `renderToStaticMarkup` (Pattern B from Plan 05-02). Cases:
- Renders dollar amount with thousands separator: `<ChipStack amount={1234} />` → html contains `$1,234`
- Returns null/empty for amount=0: `<ChipStack amount={0} />` → empty string OR no chip elements
- aria-label is set: html contains `aria-label="Bet $50"`
- Renders multiple chip circles (verify at least 3 `rounded-full` matches, OR verify presence of distinct chip color classes)

Reference Card.test.tsx and BetPicker.test.tsx for style.

**3. Update `src/components/BetArea/BetPicker.tsx`:**

Replace the current default-amount derivation with a call to `clampBetToBankroll`. Specifically:

a. Add import: `import { useBankrollActions, clampBetToBankroll } from '../../hooks/useBankrollActions'`
   (Adjust to the existing import line — combine the two imports if currently separate.)

b. Add new field selector ABOVE any conditional return:
   `const lastBet = useBankrollStore((s) => s.lastBet)`
   This must be a field selector — NOT identity destructure (Plan 04-04 lock).

c. Replace the existing `defaultAmount` derivation:
   ```ts
   // OLD:
   const defaultAmount = settings.chipDenominations.find((d) => d <= bankroll && d <= settings.maxBet)
     ?? settings.minBet
   // NEW:
   const defaultAmount = clampBetToBankroll(lastBet, bankroll, settings)
   ```

d. The `useState<number>(defaultAmount)` line stays unchanged — `useState` only uses the initial value on first mount, which is exactly the behavior we want (re-mount on each BetArea show = re-read lastBet).

   Verify: BetArea returns null when `gamePhase !== 'idle' && !== 'outcome' && !== 'natural'`, so BetPicker unmounts during play and re-mounts on next bet-eligible phase. This is what makes useState(defaultAmount) re-evaluate the initial value. Good.

**Hook ordering check (Plan 04-04 regression guard):** The new `lastBet` selector must be added alongside the existing `bankroll` and `settings` selectors at the top of the function — BEFORE any conditional logic. BetPicker has no early returns currently, so this is straightforward. Just add the line.

**4. Update `src/components/GameTable/PlayerArea.tsx`:**

Render a ChipStack on each player hand showing `handBets[i]`. Visibility rule: render whenever `handBets[i]` exists and is > 0 — this means it shows during `dealing`, `player_turn`, `dealer_reveal`, `dealer_play` (i.e. the entire active-hand lifecycle). It will NOT show in `idle` (no gameState yet) or `outcome`/`natural` (OutcomeBanner takes over there).

a. Add field selectors at the top (BEFORE the existing early return) — they must be called UNCONDITIONALLY so hook count is stable:
   ```ts
   const handBets = useBankrollStore((s) => s.handBets)
   ```
   Add this at the top of the function alongside the existing `useGameStore` calls. Add the import: `import { useBankrollStore } from '../../store/bankrollStore'`.

b. Add ChipStack import: `import { ChipStack } from '../ChipStack/ChipStack'`.

c. Inside the `playerHands.map((hand, i) => ...)` rendering, after the `<h3>` title row, render the ChipStack ABOVE or alongside the cards. Place it inside the hand container so it's visually associated with the hand, not the page:
   ```tsx
   <div className="flex items-center justify-between mb-2">
     <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">{title}</h3>
     <ChipStack amount={handBets[i] ?? 0} />
   </div>
   ```
   (Replace the existing `<h3>` element with the wrapping flex row above. The mb-3 on the original h3 → move to the flex row's mb-2.)

   The ChipStack returns null when amount is 0, so split hands that haven't had their bet deducted yet (mid-split race) render nothing — safe.

**5. Update `src/components/GameTable/OutcomeBanner.tsx`:**

Render a ChipStack inside each outcome row showing `handBets[i]`.

a. Add field selector at the top (BEFORE the existing early returns) — hook ordering rule:
   ```ts
   const handBets = useBankrollStore((s) => s.handBets)
   ```
   Add the import: `import { useBankrollStore } from '../../store/bankrollStore'`.

b. Add ChipStack import: `import { ChipStack } from '../ChipStack/ChipStack'`.

c. Inside the `playerHands.map((hand, i) => ...)` row, place the ChipStack between the cards and the outcome label. Modify the inner flex row:
   ```tsx
   <div className="flex items-center gap-3 flex-wrap">
     <span className="font-semibold text-gray-700 text-sm uppercase tracking-wide">{label}</span>
     <div className="flex items-end [&>*+*]:-ml-4">
       {hand.cards.map((card) => (
         <Card key={cardId(card)} rank={card.rank} suit={card.suit} size="sm"
               className={`${outcomeRingClass(outcome)} rounded-xl`} />
       ))}
     </div>
     <ChipStack amount={handBets[i] ?? 0} />
     <span className="font-bold text-lg ml-auto">{outcomeLabel[outcome]}</span>
   </div>
   ```

   Note: `creditOutcomes` clears handBets to `[]` when called, so the ChipStack will only render outcome bets if the OutcomeBanner is shown BEFORE creditOutcomes runs. Verify: in `useGameActions`/`scheduleNextDraw`, gamePhase transitions to 'outcome' and THEN creditOutcomes is called. If creditOutcomes clears handBets immediately, OutcomeBanner won't see them.

   **Pre-flight check before implementation:** Read `src/hooks/useGameActions.ts` to confirm the call order. If creditOutcomes runs BEFORE setState({gamePhase:'outcome'}) → OutcomeBanner never sees handBets → ChipStack would always render null on outcome rows.

   **Mitigation:** If creditOutcomes runs first, change the strategy: read `handBets` ONCE on the first render where gamePhase === 'outcome' or 'natural' using a snapshot-on-mount pattern, OR delay the handBets clear until the next dealNext call. Simpler: delay the clear. Adjust `creditOutcomes` in useBankrollActions.ts to ONLY credit (update bankroll), and move the `currentBet:null, handBets:[]` clear into `placeBet` and `dealNext` (so handBets is cleared at the start of the NEXT hand, not at the end of the current one). This keeps handBets visible during the entire outcome banner display.

   **Decision tree at execution time:**
   1. Read useGameActions.ts and check order of operations in scheduleNextDraw / outcome transition.
   2. If handBets is preserved during outcome phase already → no change needed, ChipStack shows the bet.
   3. If handBets is cleared before outcome phase → split creditOutcomes into two steps:
      - `creditOutcomes` updates bankroll only (no clear).
      - Add a new `clearBets()` action in useBankrollActions, call it from placeBet (just before setState) so the prior hand's bets are wiped right before the new bet is placed.
      - Remove the clear from creditOutcomes.
   4. Update the existing `useBankrollActions.test.ts` and `useBankrollActions.bankroll.test.ts` tests if creditOutcomes contract changed (clear is now a separate concern). If tests assert `currentBet:null, handBets:[]` after creditOutcomes, they need to assert it after clearBets/placeBet instead. Keep test count the same; just move assertions to the right call.

**6. Drill mode invariant:**

Verify drill mode is untouched. ChipStack is only rendered from `PlayerArea.tsx` and `OutcomeBanner.tsx`, which are inside `<GameTable />` only — drill mode uses `<DrillTable />`. Search to confirm no accidental import in drill components.

**Anti-pattern guards:**
- Do NOT use identity selector destructure: `useBankrollStore((s) => ({ handBets: s.handBets }))` is wrong; use `useBankrollStore((s) => s.handBets)` (Plan 04-04 lock).
- Do NOT add useBankrollStore calls AFTER the early-return `if (!gameState) return null` (Plan 04-04 hook-ordering lock).
- Do NOT add new npm dependencies (Phase 4 lock).
- Do NOT add ChipStack to drill mode components (locked: drill visually unchanged).
  </action>
  <verify>
    <automated>npx vitest run && npx tsc --noEmit && npx vite build</automated>
  </verify>
  <done>
- `src/components/ChipStack/ChipStack.tsx` exists and exports `ChipStack`
- `src/components/__tests__/ChipStack.test.tsx` exists with at least 3 tests covering: renders amount, returns null on 0, aria-label set
- BetPicker initializes `selectedAmount` from `clampBetToBankroll(lastBet, bankroll, settings)`
- PlayerArea renders `<ChipStack amount={handBets[i] ?? 0} />` per active hand (visible during dealing/play)
- OutcomeBanner renders `<ChipStack amount={handBets[i] ?? 0} />` per outcome row (visible during outcome/natural)
- Drill mode unchanged (no ChipStack imports in DrillTable or related drill components)
- All 188+ existing tests still pass; new ChipStack tests pass; total tests now 188 + new tests
- TypeScript compiles with no errors (`npx tsc --noEmit`)
- Production build succeeds (`npx vite build`)
- All useBankrollStore subscriptions use field selectors (`useBankrollStore((s) => s.field)`) — verify by grep
- All useStore hooks called above any conditional return — verify by reading PlayerArea and OutcomeBanner
  </done>
</task>

</tasks>

<verification>
**Automated:**
- `npx vitest run` — all tests pass (188 prior + ~10 new = ~198+)
- `npx tsc --noEmit` — no type errors
- `npx vite build` — production build succeeds

**Manual smoke (recommended after task 2):**
1. `npm run dev`, open the app in game mode
2. Place a $25 bet, click Deal → ChipStack visible on the hand showing "$25"
3. Hit/stand to resolve → OutcomeBanner row shows ChipStack with "$25"
4. Click Deal Hand on next BetPicker → $25 is pre-selected (chip highlighted with blue ring)
5. Refresh the page (F5) → BetPicker still pre-selects $25
6. Open DevTools, set bankroll to 10 via console: `localStorage.setItem('blackjack-bankroll', JSON.stringify({bankroll:10, lastBet:25, settings:{startingBankroll:1000,minBet:1,maxBet:500,chipDenominations:[1,5,25,100,500]}}))` → refresh → BetPicker pre-selects $5 (largest chip ≤ 10), not $25
7. Trigger a split (deal pair, hit Split) → both hands show their own ChipStack
8. Switch to Drill mode → no ChipStack visible anywhere
</verification>

<success_criteria>
- [ ] `BankrollStore.lastBet` exists and is persisted alongside bankroll + settings
- [ ] `placeBet` writes lastBet on every successful bet
- [ ] `resetBankroll` clears lastBet to null
- [ ] `clampBetToBankroll` is a pure exported helper with unit tests
- [ ] `ChipStack` component renders a stacked-chip visual with dollar total
- [ ] BetPicker pre-selects the clamped lastBet on mount
- [ ] PlayerArea shows ChipStack per active hand
- [ ] OutcomeBanner shows ChipStack per outcome row
- [ ] Drill mode visually identical (no ChipStacks)
- [ ] Refresh persists lastBet
- [ ] All 188 existing tests pass; new tests added and passing
- [ ] No new npm dependencies
- [ ] All useStore field selectors; all hooks above conditional returns
- [ ] `npx vitest run && npx tsc --noEmit && npx vite build` all green
</success_criteria>

<output>
After completion, create `.planning/quick/1-per-hand-stacked-chip-visual-persist-las/1-SUMMARY.md` documenting:
- Final ChipStack visual design (colors/sizes chosen)
- Whether creditOutcomes was split into credit + clearBets (decision tree branch taken in Task 2 step 5)
- Any test files added and final test count
- Any deviations from the plan
</output>
