---
phase: quick-2-reset-bankroll-to-startingbankroll-on-ea
plan: 2
type: execute
wave: 1
depends_on: []
files_modified:
  - src/store/bankrollStore.ts
  - src/store/__tests__/bankrollStore.test.ts
  - .planning/REQUIREMENTS.md
  - .planning/PROJECT.md
  - .planning/STATE.md
  - .planning/phases/04-bankroll/04-CONTEXT.md
  - .planning/phases/04-bankroll/04-04-PLAN.md
  - .planning/phases/04-bankroll/04-04-SUMMARY.md
autonomous: true
requirements:
  - QUICK-RESET-BANKROLL-ON-LOAD
  - BANK-03
must_haves:
  truths:
    - "On every page load, bankroll equals current settings.startingBankroll regardless of what bankroll was at the previous session's close"
    - "Settings (startingBankroll, minBet, maxBet, chipDenominations) still persist across reloads — BANK-01 unchanged"
    - "lastBet still persists across reloads — Quick Task 1 UX preserved (with existing clampBetToBankroll-on-restore logic still applying)"
    - "currentBet and handBets remain transient — unchanged"
    - "localStorage 'blackjack-bankroll' payload contains only { settings, lastBet } — no bankroll key"
    - "REQUIREMENTS.md, PROJECT.md, 04-CONTEXT.md, 04-04-PLAN.md, 04-04-SUMMARY.md, and STATE.md decisions log all reflect the retraction so future agents do not reintroduce bankroll persistence"
    - "All 208 existing tests still pass after the persistence-test rewrite"
  artifacts:
    - path: "src/store/bankrollStore.ts"
      provides: "Init loader that ignores any saved bankroll value; persistence callback that writes only { settings, lastBet }"
      contains: "settings.startingBankroll"
    - path: "src/store/__tests__/bankrollStore.test.ts"
      provides: "Rewritten persistence cases asserting bankroll always reloads to settings.startingBankroll and is NOT in the persisted payload"
      contains: "does NOT persist bankroll"
    - path: ".planning/REQUIREMENTS.md"
      provides: "BANK-03 entry rewritten to describe per-load reset behavior"
      contains: "resets to settings.startingBankroll"
    - path: ".planning/PROJECT.md"
      provides: "Active Requirements list updated; 'Bankroll persistence across browser sessions' replaced"
      contains: "starting value on each page load"
    - path: ".planning/STATE.md"
      provides: "Decisions log entry recording the BANK-03 retraction"
      contains: "Quick Task 2"
    - path: ".planning/phases/04-bankroll/04-CONTEXT.md"
      provides: "Retraction note over the prior bankroll-persistence decision"
      contains: "RETRACTED"
    - path: ".planning/phases/04-bankroll/04-04-PLAN.md"
      provides: "Retraction note on BANK-03 traceability and persistence verification step"
      contains: "RETRACTED"
    - path: ".planning/phases/04-bankroll/04-04-SUMMARY.md"
      provides: "Retraction note on BANK-03 verification line"
      contains: "RETRACTED"
  key_links:
    - from: "src/store/bankrollStore.ts buildInitialState"
      to: "settings.startingBankroll"
      via: "bankroll always initialized from merged settings.startingBankroll, never from saved.bankroll"
      pattern: "bankroll: settings.startingBankroll"
    - from: "src/store/bankrollStore.ts subscribe callback"
      to: "localStorage 'blackjack-bankroll' payload"
      via: "writes { settings, lastBet } only — no bankroll field"
      pattern: "settings: state.settings"
    - from: ".planning/REQUIREMENTS.md BANK-03"
      to: "Quick Task 2 retraction"
      via: "entry text rewritten to describe new behavior"
      pattern: "BANK-03"
---

<objective>
Retract bankroll persistence: bankroll is no longer saved to localStorage. On every page load, bankroll resets to the current `settings.startingBankroll`. `settings` and `lastBet` continue to persist; `currentBet` and `handBets` remain transient.

Purpose: User decided that carrying a depleted bankroll across reloads is friction — they want every fresh session to start at their configured starting amount (clean slate, no manual reset). Settings (how I want to play) and lastBet (Quick Task 1 convenience) stay; bankroll (what I currently have) does not.

Output:
- `bankrollStore.ts` updated so the init loader always uses `settings.startingBankroll` for bankroll, and the persistence callback writes `{ settings, lastBet }` only (drops `bankroll`).
- `bankrollStore.test.ts` persistence cases rewritten to assert the new contract (no tests deleted).
- REQUIREMENTS.md BANK-03 entry rewritten.
- PROJECT.md Active list updated to replace "Bankroll persistence across browser sessions" with the new behavior.
- 04-CONTEXT.md decision and 04-04-PLAN.md / 04-04-SUMMARY.md BANK-03 traceability lines all annotated as RETRACTED so future sessions don't re-apply the prior decision.
- STATE.md Decisions log records the retraction explicitly with a Quick Task 2 label.
</objective>

<execution_context>
@C:/Users/maxim/.claude/get-shit-done/workflows/execute-plan.md
@C:/Users/maxim/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@.planning/PROJECT.md
@.planning/REQUIREMENTS.md
@src/store/bankrollStore.ts
@src/store/__tests__/bankrollStore.test.ts
@src/hooks/useBankrollActions.ts
@.planning/phases/04-bankroll/04-CONTEXT.md
@.planning/phases/04-bankroll/04-04-PLAN.md
@.planning/phases/04-bankroll/04-04-SUMMARY.md

<interfaces>
<!-- Key contracts the executor needs. Extracted from the codebase. -->
<!-- Use these directly — no codebase exploration required. -->

From src/store/bankrollStore.ts (current shape — DO NOT change exported interface signatures):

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
  lastBet: number | null
  settings: BankrollSettings
}

const STORAGE_KEY = 'blackjack-bankroll'
```

Current `buildInitialState()` (line 46-56) reads `saved.bankroll ?? settings.startingBankroll`.
Current `loadFromStorage()` return type (line 27-44) declares a `bankroll` key in its `Partial<...>`.
Current subscribe callback (line 63-75) writes `{ bankroll, lastBet, settings }` to localStorage.

Quick Task 1 contract preserved:
- `lastBet` writes still flow through `placeBet` in useBankrollActions
- `clampBetToBankroll(lastBet, bankroll, settings)` in useBankrollActions handles "lastBet > current bankroll" on restore — still works correctly because bankroll is reset to startingBankroll, so lastBet may exceed it and Path 2 (largest affordable chip) kicks in.

From .planning/REQUIREMENTS.md (current BANK-03 entry, line 34):
```
- [x] **BANK-03**: Bankroll persists across browser sessions via localStorage
```
Plus traceability table line 76: `| BANK-03 | Phase 4 | Complete |`

From .planning/PROJECT.md Active block (line 28):
```
- [ ] Bankroll persistence across browser sessions
```

From .planning/phases/04-bankroll/04-CONTEXT.md "Persistence" decision (lines 67-71):
```
- Bankroll, starting bankroll, min bet, max bet, and chip denominations all persist via localStorage.
- On app first-load (no localStorage entry yet): use default settings (starting bankroll $1,000, min $1, max $500, chips 1/5/25/100/500). Bankroll initialized to starting bankroll.
- On subsequent loads: restore saved values verbatim. If bankroll = 0, show the "You're bust" screen on entering game mode (no auto-reset).
```

From .planning/phases/04-bankroll/04-04-PLAN.md (lines 22, 118-121, 208, 214):
```
- "Bankroll persists across browser refresh; settings persist independently"
...
Persistence (BANK-03):
  [ ] Verify bankroll persists at the value it was at refresh time
  [ ] Verify settings persist
...
- Phase 4 complete: BANK-01, BANK-02, BANK-03, BANK-04 all functional
- BANK-03: Verified — bankroll + settings persist across browser refresh; in-flight hand forfeits (locked decision)
```

From .planning/phases/04-bankroll/04-04-SUMMARY.md (line 140):
```
- BANK-03: ✓ Bankroll + settings persist across browser refresh; in-flight hand forfeits as designed
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Drop bankroll from persisted payload + rewrite store persistence tests</name>
  <files>
    src/store/bankrollStore.ts
    src/store/__tests__/bankrollStore.test.ts
  </files>
  <action>
**1) Edit `src/store/bankrollStore.ts`:**

a) Update `loadFromStorage()` return type (lines 27-44) to drop `bankroll` from the `Partial<...>` shape:

```typescript
function loadFromStorage(): Partial<{
  lastBet: number | null
  settings: BankrollSettings
}> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Partial<{
      lastBet: number | null
      settings: BankrollSettings
    }>
  } catch {
    return {}
  }
}
```

b) Update `buildInitialState()` (lines 46-56) so bankroll ALWAYS comes from `settings.startingBankroll` (never from saved storage):

```typescript
function buildInitialState(): BankrollStore {
  const saved = loadFromStorage()
  const settings: BankrollSettings = { ...DEFAULT_SETTINGS, ...(saved.settings ?? {}) }
  return {
    // bankroll resets to startingBankroll on every page load — NOT persisted (Quick Task 2 retracted prior persist decision)
    bankroll: settings.startingBankroll,
    currentBet: null,
    handBets: [],
    lastBet: saved.lastBet ?? null,
    settings,
  }
}
```

c) Update the subscribe persistence callback (lines 63-75) to write only `{ settings, lastBet }` (drop `bankroll`):

```typescript
// Subscribe and persist on every change. Only `settings` and `lastBet` are persisted.
// `bankroll` resets to settings.startingBankroll on every page load — Quick Task 2 retracted
// the prior BANK-03 bankroll-persistence decision. `currentBet`/`handBets` are transient (unchanged).
useBankrollStore.subscribe((state) => {
  if (typeof window === 'undefined') return
  try {
    const toSave = {
      settings: state.settings,
      lastBet: state.lastBet,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
  } catch {
    // Quota exceeded or unavailable — silently swallow
  }
})
```

Do NOT change the `BankrollStore` interface — `bankroll` is still a runtime field, just not persisted.
Do NOT touch `useBankrollActions.ts` — `clampBetToBankroll` already handles the "lastBet > bankroll" case via Path 2.
Do NOT touch drill mode (still untouched, no bankroll involvement).

**2) Rewrite persistence tests in `src/store/__tests__/bankrollStore.test.ts`:**

Do NOT delete tests. Rewrite them to assert the new contract. Specifically:

a) Test "hydrates saved bankroll and settings from localStorage" (lines 43-63) — rename to "hydrates saved settings and ignores any saved bankroll value (resets to startingBankroll)" and rewrite assertions:
- Seed storage with `{ bankroll: 750, settings: { startingBankroll: 2000, minBet: 5, maxBet: 1000, chipDenominations: [5, 10, 50] } }` (legacy payload from before Quick Task 2 — keep the bankroll field in the seed to prove the loader IGNORES it).
- Assert `state.bankroll === 2000` (the saved settings.startingBankroll), NOT 750.
- Assert all settings fields hydrate as before.

b) Test "merges saved settings on top of defaults so missing fields get defaults" (lines 65-76) — keep most of it, but change the `bankroll` assertion comment from "falls back to merged settings.startingBankroll" to "always equals merged settings.startingBankroll (Quick Task 2: bankroll never restored from storage)". Value assertion stays `expect(state.bankroll).toBe(1000)`.

c) Test "persists bankroll changes to localStorage" (lines 78-85) — INVERT to "does NOT persist bankroll changes to localStorage":
```typescript
it('does NOT persist bankroll changes to localStorage', async () => {
  const { useBankrollStore } = await import('../bankrollStore')
  useBankrollStore.setState({ bankroll: 500 })
  const raw = storage.get(STORAGE_KEY)
  expect(raw).toBeDefined()
  const parsed = JSON.parse(raw!) as Record<string, unknown>
  expect('bankroll' in parsed).toBe(false)
})
```

d) Test "does NOT persist currentBet or handBets" (lines 87-95) — extend to also assert `'bankroll' in parsed === false`. Rename to "does NOT persist bankroll, currentBet, or handBets". Keep all existing assertions; add the bankroll assertion.

e) Test "survives invalid JSON in localStorage and falls back to defaults" (lines 97-108) — keep as-is (still valid).

f) Test "loads default settings when localStorage is empty" (lines 29-41) — keep as-is (still valid; bankroll === 1000 because settings.startingBankroll === 1000).

g) Add ONE new test case in the top-level describe (NOT inside the `lastBet persistence` sub-describe), positioned after the inverted "does NOT persist bankroll" test:
```typescript
it('resets bankroll to settings.startingBankroll on each load even when prior session left it depleted', async () => {
  // Simulate a prior session that wrote a low bankroll (legacy payload from before Quick Task 2).
  storage.set(
    STORAGE_KEY,
    JSON.stringify({
      bankroll: 0,
      lastBet: 50,
      settings: {
        startingBankroll: 1500,
        minBet: 1,
        maxBet: 500,
        chipDenominations: [1, 5, 25, 100, 500],
      },
    }),
  )
  const { useBankrollStore } = await import('../bankrollStore')
  const state = useBankrollStore.getState()
  expect(state.bankroll).toBe(1500) // reset to startingBankroll, ignoring saved bankroll: 0
  expect(state.lastBet).toBe(50) // lastBet still hydrated
  expect(state.settings.startingBankroll).toBe(1500)
})
```

h) The `lastBet persistence` sub-describe (lines 113-157) and the `clampBetToBankroll` describe (lines 165-220) — DO NOT TOUCH. lastBet behavior unchanged.

i) The `useBankrollActions` test file `src/hooks/__tests__/useBankrollActions.test.ts` — DO NOT TOUCH. resetBankroll/placeBet/etc. tests remain valid; bankroll mutations still happen at runtime, they just don't persist.

**Self-verify before finishing:** All 208 tests pass, the new test passes, and `bankrollStore.ts` typechecks cleanly under verbatimModuleSyntax.
  </action>
  <verify>
    <automated>npm test -- --run</automated>
  </verify>
  <done>
- `bankrollStore.ts` `buildInitialState` returns `bankroll: settings.startingBankroll` (no `saved.bankroll ?? ...` fallback).
- `bankrollStore.ts` subscribe callback writes `{ settings, lastBet }` only — no bankroll key in payload.
- `bankrollStore.test.ts` persistence cases rewritten (NOT deleted): the "hydrates saved bankroll" case asserts bankroll equals settings.startingBankroll regardless of saved bankroll; "persists bankroll changes" case is inverted to assert bankroll is NOT in payload; "does NOT persist currentBet or handBets" extended to also assert bankroll absence.
- One new test added asserting bankroll resets to settings.startingBankroll even when legacy payload contains `bankroll: 0`.
- `lastBet persistence` and `clampBetToBankroll` describes untouched.
- `useBankrollActions.test.ts` untouched.
- Drill-mode files untouched.
- All tests pass: target count is 208 + 1 = 209 (one new test added; some existing tests renamed but not deleted).
  </done>
</task>

<task type="auto">
  <name>Task 2: Flip BANK-03 traceability and retract Phase 4 persistence references</name>
  <files>
    .planning/REQUIREMENTS.md
    .planning/PROJECT.md
    .planning/STATE.md
    .planning/phases/04-bankroll/04-CONTEXT.md
    .planning/phases/04-bankroll/04-04-PLAN.md
    .planning/phases/04-bankroll/04-04-SUMMARY.md
  </files>
  <action>
This task is documentation only — no code, no tests. Goal: make the prior BANK-03 persistence decision impossible to re-apply by future agents reading the planning corpus.

**1) `.planning/REQUIREMENTS.md`:**

Edit the BANK-03 entry (line 34). Replace:
```
- [x] **BANK-03**: Bankroll persists across browser sessions via localStorage
```
with:
```
- [x] **BANK-03**: Bankroll resets to `settings.startingBankroll` on every page load (Quick Task 2 retracted prior persistence decision; settings + lastBet still persist)
```

Update the traceability table line 76:
```
| BANK-03 | Phase 4 + Quick Task 2 | Complete (retracted persistence; resets per-load) |
```

Bump the "Last updated" line at the bottom from `2026-04-27` to `2026-05-08 — BANK-03 retracted bankroll persistence (Quick Task 2)`.

**2) `.planning/PROJECT.md`:**

Edit the Active Requirements list (line 28). Replace:
```
- [ ] Bankroll persistence across browser sessions
```
with:
```
- [ ] Bankroll resets to the configured starting value on each page load (settings + last bet still persist)
```

Bump the "Last updated" footer (line 61) from `2026-04-27 after initialization` to `2026-05-08 — Quick Task 2 retracted BANK-03 bankroll persistence`.

**3) `.planning/STATE.md`:**

Add a new bullet to the `### Decisions` accumulated context list (after the existing `Quick Task 1: ...` line near the bottom of that list, around line 124):
```
- Quick Task 2 (RETRACTION): BANK-03 redefined — bankroll value is NOT persisted across browser reloads. Each page load resets bankroll to current settings.startingBankroll. `settings` and `lastBet` still persist (BANK-01 unchanged; Quick Task 1 unchanged). `currentBet`/`handBets` remain transient. Reason: user decided depleted bankrolls carrying across sessions was friction; clean-slate-per-session preferred over manual reset. DO NOT REINTRODUCE BANKROLL PERSISTENCE in future plans.
```

Update the `last_updated` frontmatter timestamp (line 6) to today's date in ISO form: `"2026-05-08T..."` — keep the existing time portion or use `T12:00:00Z`.

Update the Quick Tasks Completed table at the bottom (around line 142-143). Add a new row:
```
| 2 | Reset bankroll to startingBankroll on each page load (BANK-03 retraction) | 2026-05-08 | <commit hash will be filled in by execute> | [2-reset-bankroll-to-startingbankroll-on-ea](./quick/2-reset-bankroll-to-startingbankroll-on-ea/) |
```

Note: leave the commit hash placeholder as `<pending>` if execute-plan handles commit-hash insertion later; otherwise the executor can fill it in after the commit.

Update the `Last activity` line (around line 28) to:
```
Last activity: 2026-05-08 — Quick Task 2 complete: BANK-03 retracted; bankroll resets to startingBankroll on each page load (settings + lastBet still persist).
```

Update the `Resume file` line at the bottom (line 149) to:
```
Resume file: .planning/quick/2-reset-bankroll-to-startingbankroll-on-ea/2-SUMMARY.md
```

**4) `.planning/phases/04-bankroll/04-CONTEXT.md`:**

Edit the `### Persistence` block (lines 67-71). Wrap the existing three bullets with a RETRACTED banner — DO NOT delete the original bullets (they're historical record of what Phase 4 originally decided). Format:

Replace lines 67-71 with:
```
### Persistence

> **RETRACTED 2026-05-08 by Quick Task 2.** The bullets below describe the ORIGINAL Phase 4 decision. The current behavior is: **bankroll resets to `settings.startingBankroll` on every page load — bankroll is NOT persisted to localStorage**. `settings` (startingBankroll, minBet, maxBet, chipDenominations) and `lastBet` continue to persist. Future agents: do NOT reintroduce bankroll persistence based on the bullets below. See `.planning/quick/2-reset-bankroll-to-startingbankroll-on-ea/` for rationale.

<details>
<summary>Original Phase 4 persistence decision (RETRACTED — historical only)</summary>

- Bankroll, starting bankroll, min bet, max bet, and chip denominations all persist via localStorage.
- On app first-load (no localStorage entry yet): use default settings (starting bankroll $1,000, min $1, max $500, chips 1/5/25/100/500). Bankroll initialized to starting bankroll.
- On subsequent loads: restore saved values verbatim. If bankroll = 0, show the "You're bust" screen on entering game mode (no auto-reset).

</details>
```

**5) `.planning/phases/04-bankroll/04-04-PLAN.md`:**

Annotate the BANK-03-related lines without deleting them. The executor should:

a) Find line 22 (the must-have truth `"Bankroll persists across browser refresh; settings persist independently"`) and append `(RETRACTED by Quick Task 2 — bankroll resets to startingBankroll on each load; settings still persist)` to the truth string. Keep the line a valid YAML/string entry.

b) Find lines 118-121 (the Persistence (BANK-03) verification block) and prepend a comment line above them:
```
> **NOTE (Quick Task 2 retraction):** This persistence verification is HISTORICAL. Current behavior: bankroll resets to settings.startingBankroll on each page load. Settings still persist. The verification steps below are kept for historical traceability.
```

c) Find line 208 (`Phase 4 complete: BANK-01, BANK-02, BANK-03, BANK-04 all functional`) and append `(BANK-03 redefined by Quick Task 2 2026-05-08)` to the line.

d) Find line 214 (`BANK-03: Verified — bankroll + settings persist across browser refresh; in-flight hand forfeits (locked decision)`) and append on a NEW line directly below:
```
  - **RETRACTED 2026-05-08 (Quick Task 2):** BANK-03 redefined — bankroll resets to settings.startingBankroll on each page load. Settings and lastBet still persist; in-flight hand still forfeits.
```
Match the bullet indentation of the line above it.

**6) `.planning/phases/04-bankroll/04-04-SUMMARY.md`:**

Find line 140 (`BANK-03: ✓ Bankroll + settings persist across browser refresh; in-flight hand forfeits as designed`) and append on a NEW line directly below it:
```
- **RETRACTED 2026-05-08 (Quick Task 2):** BANK-03 redefined — bankroll resets to settings.startingBankroll on each page load. Settings and lastBet still persist. See `.planning/quick/2-reset-bankroll-to-startingbankroll-on-ea/` for the retraction record.
```
Match the bullet indentation of the original line.

**Verification details:**
- After all edits, every BANK-03 reference in the planning corpus should either describe the new behavior OR be marked RETRACTED with a pointer to Quick Task 2.
- Run a quick grep to confirm: `grep -rn "BANK-03" .planning/` should show every match either reflecting the new contract or carrying a RETRACTED banner.
- Do NOT touch 04-01-PLAN.md, 04-01-SUMMARY.md, 04-02-PLAN.md, 04-02-SUMMARY.md, 04-03-PLAN.md, 04-03-SUMMARY.md, 04-RESEARCH.md, 04-VERIFICATION.md, or ROADMAP.md unless they contain a hard claim that "bankroll persists across reloads" — if any do, add a one-line RETRACTED note pointing here. (A grep pass is part of the verify step.)
  </action>
  <verify>
    <automated>node -e "const {execSync}=require('child_process');const out=execSync('git grep -n \"BANK-03\\|bankroll persist\\|persist bankroll\" .planning/').toString();const lines=out.split('\\n').filter(Boolean);const bad=lines.filter(l=>!/RETRACTED|retracted|resets to|reset to|does NOT|not persist|Quick Task 2|2-reset-bankroll/i.test(l));if(bad.length){console.error('Unannotated BANK-03 / persistence claims found:');bad.forEach(b=>console.error(' '+b));process.exit(1);}console.log('All BANK-03 / bankroll-persistence references are annotated. Lines checked: '+lines.length);"</automated>
  </verify>
  <done>
- REQUIREMENTS.md BANK-03 entry rewritten; traceability row updated; "Last updated" bumped.
- PROJECT.md Active list entry replaced; footer date bumped.
- STATE.md decisions log has a "Quick Task 2 (RETRACTION)" entry; Last activity, Resume file, and Quick Tasks Completed table all updated; last_updated frontmatter timestamp bumped.
- 04-CONTEXT.md Persistence block prefixed with RETRACTED banner; original bullets preserved inside `<details>` for historical traceability.
- 04-04-PLAN.md must-have truth annotated; Persistence verification block prefaced with retraction note; final BANK-03 verification line followed by RETRACTED bullet.
- 04-04-SUMMARY.md BANK-03 verification line followed by RETRACTED bullet.
- Verify automation passes: every BANK-03 / "bankroll persist" reference in `.planning/` is either describing the new contract or marked RETRACTED with a pointer to Quick Task 2.
  </done>
</task>

</tasks>

<verification>

**Code-level (Task 1):**
- `npm test -- --run` passes (target ~209 tests; 208 prior + 1 new "resets bankroll to startingBankroll on each load" case; no deletions).
- Manual smoke (optional, executor can skip if all tests pass): `npm run dev`, set bankroll to a non-default state by playing a hand, refresh — bankroll should snap back to settings.startingBankroll while lastBet pre-selects.
- `localStorage.getItem('blackjack-bankroll')` after any state change should parse to an object with keys `settings` and `lastBet` only (no `bankroll`, no `currentBet`, no `handBets`).

**Doc-level (Task 2):**
- `grep -rn "BANK-03" .planning/` shows zero entries describing "bankroll persists" without a RETRACTED annotation or rewrite.
- `grep -rn "bankroll persist\|persist bankroll" .planning/` returns only annotated/retracted/historical lines.

**Cross-cutting:**
- `useBankrollActions.ts` untouched (clampBetToBankroll Path 2 already handles lastBet > startingBankroll on restore — no behavior change needed).
- Drill mode untouched.
- All useStore hooks above conditional returns rule already in place from Plan 04-04 (no new component touched here).
- Field selectors rule preserved (only store internals touched).

</verification>

<success_criteria>

1. On every page load, `useBankrollStore.getState().bankroll === settings.startingBankroll` regardless of any prior bankroll value (proven by new test + the rewritten "hydrates saved" test).
2. localStorage `blackjack-bankroll` payload contains exactly `{ settings, lastBet }` after any state change (proven by inverted "does NOT persist bankroll" test + extended "does NOT persist currentBet or handBets" test).
3. `lastBet` and all settings fields still persist and hydrate correctly across reloads (existing lastBet-persistence sub-describe and the renamed "hydrates saved settings" test cover this).
4. Quick Task 1 UX preserved: when restored lastBet exceeds the reset bankroll, BetPicker still pre-selects the largest affordable chip via `clampBetToBankroll` Path 2 (no test rewrite needed; Path 2 logic is unchanged and already covered).
5. All 208 prior tests still pass; one new test added; no test deleted.
6. REQUIREMENTS.md, PROJECT.md, 04-CONTEXT.md, 04-04-PLAN.md, 04-04-SUMMARY.md reflect the retraction; STATE.md decisions log records the retraction explicitly with a "DO NOT REINTRODUCE" instruction for future agents.
7. Drill mode is functionally and visually unchanged.

</success_criteria>

<output>
After completion, create `.planning/quick/2-reset-bankroll-to-startingbankroll-on-ea/2-SUMMARY.md` describing:
- What changed in `bankrollStore.ts` (init loader + persistence callback)
- Which tests were rewritten / added (with old name → new name mapping where applicable)
- Final test count
- The full list of doc files updated and the form of each retraction annotation
- A short "Future agents" note: bankroll is NOT persisted, never reintroduce
</output>
