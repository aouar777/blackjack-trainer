# Requirements: Blackjack Trainer

**Defined:** 2026-04-27
**Core Value:** Help players internalize basic blackjack strategy by giving immediate, visual feedback on every decision

## v1 Requirements

### Game Engine

- [x] **ENG-01**: User sees a hand dealt from a 6-deck shoe with standard Vegas rules (dealer stands soft 17, double after split)
- [x] **ENG-02**: User can hit, stand, double down, or split with buttons that enable/disable contextually (split only on pairs, double only on first two cards)
- [x] **ENG-03**: User sees their cards and computed hand total, correctly displaying hard vs soft totals (e.g. "Soft 17" vs "Hard 17")
- [x] **ENG-04**: User sees the dealer's upcard prominently displayed, with hole card hidden until dealer's turn
- [x] **ENG-05**: Natural blackjack (ace + 10-value on first two cards) is detected and resolved before action buttons appear

### Strategy Feedback

- [x] **FEED-01**: User receives immediate correct/incorrect feedback after every decision
- [x] **FEED-02**: When incorrect, user sees what the correct move was (e.g. "Correct move: Hit")
- [x] **FEED-03**: User sees an explanation of why the correct move is optimal for that specific hand (e.g. "Hit A,7 vs 9 because your soft 18 loses to dealer's likely 19")
- [x] **FEED-04**: User sees a basic strategy chart with the current hand's cell highlighted after each decision
- [x] **FEED-05**: Strategy lookup table matches 6-deck, dealer stands soft 17, double after split rules exactly

### Game Modes

- [x] **MODE-01**: User can play in drill mode — see hand + dealer upcard, pick action, get feedback, next hand immediately
- [x] **MODE-02**: User can play in full game mode — hand is played out with dealer reveal, hit sequence, and win/loss/push outcome
- [x] **MODE-03**: User can switch between drill mode and full game mode at any time

### Stats & Tracking

- [ ] **STAT-01**: User sees session stats — total hands played and percentage of correct strategy decisions
- [ ] **STAT-02**: User's stats persist across browser sessions via localStorage
- [ ] **STAT-03**: User sees weak spots — accuracy breakdown by hand type (hard totals, soft totals, pairs)
- [ ] **STAT-04**: User sees their most-missed specific hands (e.g. "16 vs 10: 40% correct over 25 hands")

## v2 Requirements

### Rule Customization

- **RULE-01**: User can configure number of decks (1, 2, 4, 6, 8)
- **RULE-02**: User can toggle dealer hits/stands on soft 17
- **RULE-03**: User can enable/disable surrender option

## Out of Scope

| Feature | Reason |
|---------|--------|
| Card counting trainer | Different skill, different UX, high risk of shipping poorly — separate product scope |
| Real money / chip betting | Shifts focus from strategy accuracy to bankroll variance, undermines learning goal |
| Multiplayer / shared sessions | Requires backend, dwarfs feature value for a personal training tool |
| Accounts / authentication | localStorage sufficient for target audience (personal + friends, same device) |
| Mobile native app | Web-first, works on mobile browsers |
| Surrender option | Not included in standard Vegas rules for v1 scope |
| Undo button | Trains wrong reflex — real casino has no undo |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| ENG-01 | Phase 1 | Complete (01-01) |
| ENG-02 | Phase 1 | Complete |
| ENG-03 | Phase 1 | Complete (01-01) |
| ENG-04 | Phase 1 | Complete |
| ENG-05 | Phase 1 | Complete (01-01) |
| FEED-05 | Phase 1 | Complete |
| FEED-01 | Phase 2 | Complete |
| FEED-02 | Phase 2 | Complete |
| FEED-03 | Phase 2 | Complete |
| FEED-04 | Phase 2 | Complete |
| MODE-01 | Phase 2 | Complete |
| MODE-03 | Phase 2 | Complete |
| MODE-02 | Phase 3 | In progress (03-01 logic layer complete; UI in 03-02/03-03) |
| STAT-01 | Phase 4 | Pending |
| STAT-02 | Phase 4 | Pending |
| STAT-03 | Phase 4 | Pending |
| STAT-04 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 17 total
- Mapped to phases: 17
- Unmapped: 0 ✓

---
*Requirements defined: 2026-04-27*
*Last updated: 2026-04-27 after roadmap creation*
