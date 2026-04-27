# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-04-27)

**Core value:** Help players internalize basic blackjack strategy by giving immediate, visual feedback on every decision
**Current focus:** Phase 1 — Engine and Strategy

## Current Position

Phase: 1 of 4 (Engine and Strategy)
Plan: 1 of ? in current phase
Status: In progress
Last activity: 2026-04-27 — Completed Plan 01 (scaffold + engine foundation)

Progress: [█░░░░░░░░░] 10%

## Performance Metrics

**Velocity:**
- Total plans completed: 1
- Average duration: 6 min
- Total execution time: 6 min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-engine-and-strategy | 1 | 6 min | 6 min |

**Recent Trend:**
- Last 5 plans: 6 min
- Trend: —

*Updated after each plan completion*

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

### Pending Todos

None.

### Blockers/Concerns

None.

## Session Continuity

Last session: 2026-04-27
Stopped at: Completed 01-01-PLAN.md — Vite scaffold + engine foundation (card, deck, hand) with 34 passing tests
Resume file: None
