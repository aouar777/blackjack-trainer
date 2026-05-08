# Blackjack Trainer

## What This Is

A web app where you and your friends can play blackjack and train basic strategy. It shows your hand and the dealer's upcard, lets you choose an action, and tells you whether your decision matches optimal basic strategy — with an explanation of why and a visual highlight on the strategy chart.

## Core Value

Help players internalize basic blackjack strategy by giving immediate, visual feedback on every decision.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Play blackjack hands with standard Vegas rules (6 deck, dealer stands soft 17, double after split, no surrender)
- [ ] Choose action (hit, stand, double, split) and see if it matches basic strategy
- [ ] Get an explanation of why the correct move is correct for that specific hand
- [ ] See the correct move highlighted on a basic strategy chart
- [ ] Full game mode — play the hand out, deal hits, reveal dealer cards, track win/loss
- [ ] Drill mode — just show hand + dealer upcard, pick a move, get feedback, next hand
- [ ] Switch between full game and drill modes
- [ ] Customizable bankroll with per-hand bet sizing in game mode (deduct on deal, credit on resolve)
- [ ] Bankroll resets to the configured starting value on each page load (settings + last bet still persist)
- [ ] Bankroll reset back to the configured starting value with confirmation

### Out of Scope

- Multiplayer / real-time play with friends — each player uses the app independently
- Real-money handling / payment integration — bankroll is a local virtual balance only (no money in/out of the app)
- Custom rule configurations — standard Vegas rules only for v1
- Mobile native app — web-first, works on mobile browsers
- Surrender option — not included in standard Vegas rules for this version
- Account system / authentication — bankroll and settings stored locally

## Context

- Target audience: the developer and friends who want to memorize basic strategy
- No backend needed for v1 — all game logic and stats can run client-side
- Basic strategy is a well-defined, deterministic lookup based on player hand vs dealer upcard
- The strategy chart is a standard reference — hard totals, soft totals, and pairs vs dealer 2-A

## Constraints

- **Tech stack**: Web app, no backend required for v1 — client-side only
- **Rules**: Standard Vegas rules only (6 deck, dealer stands soft 17, double after split)
- **Storage**: Local storage for stats persistence (no accounts)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Client-side only | No accounts, no backend complexity — stats in localStorage | — Pending |
| Standard Vegas rules only | Simplifies strategy lookup, covers the most common casino rules | — Pending |
| Both game + drill modes | Full play for fun, drill for focused practice | — Pending |

---
*Last updated: 2026-05-08 — Quick Task 2 retracted BANK-03 bankroll persistence*
