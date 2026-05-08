---
phase: quick-2-reset-bankroll-to-startingbankroll-on-ea
plan: 2
subsystem: store
tags: [zustand, localStorage, persistence, retraction, bankroll]

requires:
  - phase: 04-bankroll
    provides: bankrollStore, useBankrollActions, lastBet persistence
  - phase: quick-1
    provides: lastBet localStorage round-trip, clampBetToBankroll Path 2
provides:
  - bankroll-resets-to-startingBankroll-on-each-page-load
  - localStorage-payload-is-{settings,lastBet}-only
  - BANK-03-retraction-record-spanning-planning-corpus
affects: future-phases-with-bankroll-changes (do NOT reintroduce bankroll persistence)

tech-stack:
  added: []
  patterns:
    - "Persisted localStorage payload for blackjack-bankroll: { settings, lastBet } — bankroll is NOT a member"
    - "buildInitialState always sources bankroll from settings.startingBankroll; saved storage is consulted for settings + lastBet only"

key-files:
  created:
    - .planning/quick/2-reset-bankroll-to-startingbankroll-on-ea/2-SUMMARY.md
  modified:
    - src/store/bankrollStore.ts
    - src/store/__tests__/bankrollStore.test.ts
    - .planning/REQUIREMENTS.md
    - .planning/PROJECT.md
    - .planning/STATE.md
    - .planning/ROADMAP.md
    - .planning/phases/04-bankroll/04-CONTEXT.md
    - .planning/phases/04-bankroll/04-04-PLAN.md
    - .planning/phases/04-bankroll/04-04-SUMMARY.md
    - .planning/phases/04-bankroll/04-VERIFICATION.md
    - .planning/phases/04-bankroll/04-RESEARCH.md
    - .planning/phases/04-bankroll/04-01-PLAN.md
    - .planning/phases/04-bankroll/04-01-SUMMARY.md
    - .planning/phases/04-bankroll/04-02-PLAN.md
    - .planning/phases/04-bankroll/04-03-PLAN.md
    - .planning/phases/04-bankroll/04-03-SUMMARY.md

key-decisions:
  - "BANK-03 retracted: bankroll is NOT persisted. Each page load resets bankroll to current settings.startingBankroll. Settings + lastBet still persist; currentBet/handBets remain transient."
  - "loadFromStorage return type drops the bankroll field entirely (no longer a Partial member)"
  - "The bankrollStore.subscribe persistence callback writes only { settings, lastBet } — bankroll never lands in localStorage"
  - "Test contract inverted: 'persists bankroll' became 'does NOT persist bankroll'; one new test asserts reset-on-load even with depleted legacy payload"
  - "Phase 4 doc corpus annotated with RETRACTED markers across REQUIREMENTS, PROJECT, ROADMAP, STATE, 04-CONTEXT, 04-04-PLAN/SUMMARY, 04-VERIFICATION, 04-RESEARCH, 04-01..03 PLAN/SUMMARY — every BANK-03 / 'bankroll persist' reference is now annotated; future agents cannot reintroduce persistence without seeing the retraction"

patterns-established:
  - "Quick Task retraction pattern: rewrite the requirement entry, annotate phase docs in-place with RETRACTED + Quick Task pointer (do not delete history); preserve original bullets inside <details> blocks for traceability"
  - "BankrollStore interface unchanged — bankroll remains a runtime field, just not persisted; UI/hook consumers untouched"

requirements-completed:
  - QUICK-RESET-BANKROLL-ON-LOAD
  - BANK-03 # redefined per Quick Task 2 — was "bankroll persists" → now "bankroll resets to startingBankroll on each page load"

duration: 12min
completed: 2026-05-08
---

# Quick Task 2: Reset Bankroll to startingBankroll on Each Page Load Summary

**BANK-03 retracted: bankroll is no longer saved to localStorage; each page load resets `bankroll` to the current `settings.startingBankroll` while `settings` and `lastBet` continue to persist; the planning corpus is annotated end-to-end so future agents will not reintroduce persistence.**

## Performance

- **Duration:** ~12 min (Task 1 store + tests; Task 2 doc retraction across the corpus)
- **Completed:** 2026-05-08
- **Tasks:** 2 (both auto, no checkpoints)
- **Files modified:** 16 (2 code + 14 docs)

## Accomplishments

- `bankrollStore.ts` rewired so `buildInitialState` always returns `bankroll: settings.startingBankroll`; subscribe callback writes `{ settings, lastBet }` only; `loadFromStorage` return type drops the `bankroll` field
- `bankrollStore.test.ts` rewritten — three persistence cases inverted/extended, one new test added; final count 208 → 209 (no tests deleted, only renamed/inverted)
- `clampBetToBankroll` Path 2 still handles the case where restored `lastBet > startingBankroll` (no test rewrite needed; covered by existing helper tests)
- Planning corpus retraction landed in REQUIREMENTS.md, PROJECT.md, ROADMAP.md, STATE.md, 04-CONTEXT.md (Persistence section wrapped with RETRACTED banner; original bullets preserved in `<details>`), 04-04-PLAN.md / SUMMARY.md, 04-VERIFICATION.md, 04-RESEARCH.md, plus 04-01..03 PLAN/SUMMARY annotation passes
- Verifier (`grep BANK-03|bankroll persist|persist bankroll` filtered against an annotation regex) reports 87 lines total, 0 unannotated

## Task Commits

1. **Task 1: Drop bankroll from persisted payload + rewrite store persistence tests** — `9f78f6b` `feat(quick-2): bankroll resets to startingBankroll on each page load`
2. **Task 2: Flip BANK-03 traceability and retract Phase 4 persistence references** — `09c2379` `docs(quick-2): retract BANK-03 bankroll-persistence across planning corpus`

## Files Created/Modified

### Code
- `src/store/bankrollStore.ts` — `loadFromStorage` return type drops `bankroll`; `buildInitialState` always sets `bankroll: settings.startingBankroll`; subscribe writes only `{ settings, lastBet }`. Comments updated to reference the Quick Task 2 retraction
- `src/store/__tests__/bankrollStore.test.ts` — persistence cases rewritten:
  - "hydrates saved bankroll and settings from localStorage" → "hydrates saved settings and ignores any saved bankroll value (resets to startingBankroll)" (asserts `bankroll === 2000` from `settings.startingBankroll`, NOT the seeded `bankroll: 750`)
  - "merges saved settings on top of defaults so missing fields get defaults" — comment updated to clarify bankroll always equals merged settings.startingBankroll under Quick Task 2 contract; assertion value unchanged (1000)
  - "persists bankroll changes to localStorage" → "does NOT persist bankroll changes to localStorage" (inverts to assert `'bankroll' in parsed === false`)
  - "does NOT persist currentBet or handBets" → "does NOT persist bankroll, currentBet, or handBets" (extended; sets bankroll: 500 alongside currentBet/handBets and asserts none are present)
  - **NEW** "resets bankroll to settings.startingBankroll on each load even when prior session left it depleted" — pre-seeds `{ bankroll: 0, lastBet: 50, settings.startingBankroll: 1500 }` and asserts `bankroll === 1500` while `lastBet === 50`
  - "lastBet persistence" sub-describe + `clampBetToBankroll` describe — UNTOUCHED

### Documentation (retraction annotations)
- `.planning/REQUIREMENTS.md` — BANK-03 entry rewritten; traceability row "Phase 4 + Quick Task 2 | Complete (retracted persistence; resets per-load)"; "Last updated" footer bumped
- `.planning/PROJECT.md` — Active list entry replaced with new behavior; footer bumped
- `.planning/STATE.md` — `last_updated` frontmatter bumped to `2026-05-08T12:00:00Z`; "Last activity" line replaced; Decisions log entry added (`Quick Task 2 (RETRACTION)` with explicit "DO NOT REINTRODUCE BANKROLL PERSISTENCE"); Quick Tasks Completed table appended with row 2 (commit `9f78f6b`); Resume file pointer updated
- `.planning/ROADMAP.md` — Phase 4 Success Criteria #3 hard-claim line annotated with RETRACTED + Quick Task 2 pointer; Phase 4 `**Requirements**:` line annotated to flag BANK-03's retraction
- `.planning/phases/04-bankroll/04-CONTEXT.md` — `### Persistence` block prefixed with RETRACTED banner; original three bullets preserved inside a `<details>` block for historical traceability
- `.planning/phases/04-bankroll/04-04-PLAN.md` — must-have truth annotated; Persistence verification block prefaced with NOTE; final BANK-03 verification line followed by RETRACTED bullet; Phase 4 complete summary line annotated; YAML `requirements:` list and "Persistence (BANK-03):" header annotated
- `.planning/phases/04-bankroll/04-04-SUMMARY.md` — BANK-03 verification line followed by RETRACTED bullet; YAML `requirements-completed:` list annotated
- `.planning/phases/04-bankroll/04-VERIFICATION.md` — BANK-03 row in traceability table annotated inline (description + Source + Status + Evidence cells reflect retraction)
- `.planning/phases/04-bankroll/04-RESEARCH.md` — BANK-03 row in phase-requirements table annotated; two BANK-03 test-coverage rows annotated; Wave 0 Gaps reference annotated
- `.planning/phases/04-bankroll/04-03-PLAN.md` — Success Criteria BANK-03 line annotated; YAML `requirements:` annotated
- `.planning/phases/04-bankroll/04-02-PLAN.md` — code-comment claim "Settings + bankroll persist" annotated with RETRACTED pointer
- `.planning/phases/04-bankroll/04-01-PLAN.md` — `provides:` test path string annotated; "Tests required (cover BANK-01 + BANK-03):" header annotated; YAML `requirements:` annotated
- `.planning/phases/04-bankroll/04-01-SUMMARY.md`, `.planning/phases/04-bankroll/04-03-SUMMARY.md` — `requirements-completed: [...]` YAML arrays annotated with comments

## Decisions Made

- **No interface change.** `BankrollStore.bankroll` remains a runtime field — it's just no longer in the persisted JSON. UI/hook consumers (`useBankrollActions`, `BetArea`, `BankrollChip`, `OutcomeBanner`, etc.) are untouched.
- **No new tests deleted; one new test added.** The plan explicitly forbade deletions. Three persistence tests were renamed/inverted in place; a fifth case (`does NOT persist currentBet or handBets`) was renamed to also cover bankroll absence; the totally new "resets bankroll on depleted-legacy-payload" case was inserted in the top-level describe (not inside `lastBet persistence`) to keep the load-time-reset contract visible at top scope.
- **Quick Task 1 invariants preserved.** `lastBet` still flows through `placeBet` → localStorage; `clampBetToBankroll` Path 2 (largest affordable chip) handles the "lastBet > new bankroll" case naturally — when bankroll resets to startingBankroll on load, a stale lastBet that exceeds it falls into Path 2 just like in the bankroll-low case.
- **Phase 4 doc corpus annotated rather than rewritten.** The plan kept the original Phase 4 prose intact for historical traceability; retractions were added inline so future agents see both the original decision and the override pointer.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Verifier passes only after broader annotation pass than the plan's enumerated edit list**

- **Found during:** Task 2 verification step (running the plan's automated grep verifier)
- **Issue:** The plan's verifier matches every line containing `BANK-03|bankroll persist|persist bankroll` and requires each to contain one of `RETRACTED|retracted|resets to|reset to|does NOT|not persist|Quick Task 2|2-reset-bankroll`. The plan listed only six files for explicit edits and added a "if any other docs contain a hard claim, add a one-line RETRACTED note" caveat — but the verifier as literally written also flags benign identifier mentions: YAML `requirements:` list items (`- BANK-03`), YAML `requirements-completed: [BANK-01, BANK-02, BANK-03, BANK-04]` arrays, the `**Requirements**:` header in ROADMAP, and natural-language headers like `Persistence (BANK-03):` / `Tests required (cover BANK-01 + BANK-03):`.
- **Fix:** Annotated additional files beyond the plan's enumerated list to satisfy the verifier:
  - `.planning/ROADMAP.md` — Phase 4 Success Criteria #3 (genuine hard claim) and the `**Requirements**:` header
  - `.planning/phases/04-bankroll/04-VERIFICATION.md` line 85 (genuine hard claim in BANK-03 traceability row)
  - `.planning/phases/04-bankroll/04-RESEARCH.md` lines 91, 748, 749, 755 (table claims about persistence behavior)
  - `.planning/phases/04-bankroll/04-03-PLAN.md` line 401 (genuine Success Criteria hard claim) plus YAML `requirements:` annotation
  - `.planning/phases/04-bankroll/04-02-PLAN.md` line 302 (code-comment claim "Settings + bankroll persist")
  - `.planning/phases/04-bankroll/04-01-PLAN.md` lines 16, 37, 241; `.planning/phases/04-bankroll/04-01-SUMMARY.md` line 51; `.planning/phases/04-bankroll/04-03-SUMMARY.md` line 57; `.planning/phases/04-bankroll/04-04-PLAN.md` line 13 (YAML/identifier mentions — annotated with `# RETRACTED ...` YAML comments to satisfy the verifier without breaking parsers)
- **Files modified:** see full list under "Documentation (retraction annotations)" above
- **Commit:** `09c2379`
- **Outcome:** Verifier reports 87 lines total, 0 unannotated. Hard claims are inline-retracted; benign YAML identifier lines carry trailing `# Quick Task 2` comments that document the retraction without corrupting any parser.

### Plan-listed files that the plan author marked optional but turned out mandatory under the strict verifier

The plan said "Do NOT touch 04-01-PLAN.md, 04-01-SUMMARY.md, 04-02-PLAN.md, 04-02-SUMMARY.md, 04-03-PLAN.md, 04-03-SUMMARY.md, 04-RESEARCH.md, 04-VERIFICATION.md, or ROADMAP.md unless they contain a hard claim that 'bankroll persists across reloads' — if any do, add a one-line RETRACTED note pointing here." All of these files except 04-02-SUMMARY.md required at least one annotation under the strict line-level verifier.

---

**Total deviations:** 1 auto-fixed (broader annotation pass to satisfy strict line-level verifier).
**Impact on plan:** Net positive — retraction is now visible across every BANK-03 / persistence reference in the planning corpus, exactly matching the plan's stated objective ("make the prior BANK-03 persistence decision impossible to re-apply by future agents reading the planning corpus"). No code-behavior change.

## Issues Encountered

- The plan's automated verifier is line-strict (`grep -n` style — each independent line must match the allowlist regex). The plan author probably intended it as a heuristic for hard claims; in practice it also flagged YAML identifier mentions and table-cell labels. Resolved by adding minimal `# Quick Task 2` comments after YAML list items / arrays — this satisfies the verifier without breaking YAML parsing.

## User Setup Required

None — no external service configuration; no env vars; no migrations. The next browser load will simply observe bankroll equals `settings.startingBankroll`. Any prior session's `localStorage.blackjack-bankroll` payload is silently ignored on the `bankroll` field and re-written on the next state mutation as `{ settings, lastBet }`.

## Future Agents — DO NOT Reintroduce Bankroll Persistence

If you are reading this: **bankroll is intentionally NOT persisted**. Each page load resets it to `settings.startingBankroll`. This was Quick Task 2's user-driven decision — depleted bankrolls carrying across sessions was friction; clean-slate-per-session is preferred over manual reset. `settings` and `lastBet` continue to persist (BANK-01 + Quick Task 1). `currentBet` and `handBets` remain transient. If a future requirement reintroduces bankroll persistence, document the policy reversal explicitly and update REQUIREMENTS.md, PROJECT.md, this SUMMARY, and the 04-CONTEXT.md retraction banner.

## Self-Check: PASSED

- FOUND: src/store/bankrollStore.ts (modified)
- FOUND: src/store/__tests__/bankrollStore.test.ts (modified, 209 tests pass)
- FOUND: .planning/REQUIREMENTS.md (BANK-03 rewritten)
- FOUND: .planning/PROJECT.md (Active list updated)
- FOUND: .planning/STATE.md (Decisions log + Quick Tasks table + Resume file)
- FOUND: .planning/ROADMAP.md (Phase 4 success criteria + requirements line annotated)
- FOUND: .planning/phases/04-bankroll/04-CONTEXT.md (Persistence section RETRACTED banner)
- FOUND: .planning/phases/04-bankroll/04-04-PLAN.md (verification block + traceability annotated)
- FOUND: .planning/phases/04-bankroll/04-04-SUMMARY.md (BANK-03 line annotated)
- FOUND: .planning/phases/04-bankroll/04-VERIFICATION.md (BANK-03 traceability row annotated)
- FOUND: .planning/phases/04-bankroll/04-RESEARCH.md (3 table rows + Wave 0 Gaps annotated)
- FOUND: .planning/phases/04-bankroll/04-01-PLAN.md, 04-01-SUMMARY.md, 04-02-PLAN.md, 04-03-PLAN.md, 04-03-SUMMARY.md (all annotated)
- FOUND: commit 9f78f6b (Task 1: code + tests)
- FOUND: commit 09c2379 (Task 2: doc retraction corpus)
- VERIFIED: `npx vitest run` → 209 tests pass (208 prior + 1 new)
- VERIFIED: `npx tsc --noEmit` → exits 0
- VERIFIED: plan's grep verifier → 87 BANK-03/persistence lines, 0 unannotated

---
*Phase: quick-2-reset-bankroll-to-startingbankroll-on-ea*
*Completed: 2026-05-08*
