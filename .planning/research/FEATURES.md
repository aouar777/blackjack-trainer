# Feature Research

**Domain:** Blackjack basic strategy trainer web app
**Researched:** 2026-04-27
**Confidence:** MEDIUM (multiple competitor products analyzed, community feedback reviewed, no primary user interviews)

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Deal a playable blackjack hand | Core game loop — without it there's nothing to train | LOW | 6-deck, shuffle logic, card draw. Standard Vegas rules for this project. |
| Hit / Stand / Double / Split action buttons | These are the four decisions in blackjack. Missing any makes the trainer feel broken | LOW | Disable contextually (e.g., split only on pairs, double only on first two cards) |
| Immediate correct/incorrect feedback per action | Every trainer in the market does this. Users expect instant feedback on every decision | LOW | A simple correct/incorrect indicator is baseline; explanation is a differentiator |
| Show what the correct move was when player is wrong | Users reported frustration when trainers only say "wrong" with no correction | LOW | Display the correct action label (Hit, Stand, etc.) |
| Basic strategy accuracy percentage for the session | "Hands played, % correct" is displayed by every competitor. Users track this to gauge improvement | LOW | Session-scoped counter; reset on new session |
| Strategy chart reference accessible during play | Every market competitor offers a chart lookup. Users expect it as a learning crutch | MEDIUM | Rendering the full hard/soft/pairs chart as a visual table |
| Visible dealer upcard | Foundational to the game — strategy depends on the upcard | LOW | Display the upcard prominently; hide hole card until dealer turn |
| Visible player hand with total | Users need to see their cards and computed total to make decisions | LOW | Must handle soft totals (Ace counted as 11 or 1) and pairs correctly |
| Drill mode (hand-by-hand, no playing out) | Widely supported across competitors (blackjack-trainer.net, blackjackinfo, 21count). Fastest way to practice volume | MEDIUM | Show hand + upcard, pick action, feedback, next hand immediately |
| Full game mode (play hand to completion) | Users want to simulate the real casino experience, not just quizzes | MEDIUM | Deal hits, dealer reveal, outcome (win/loss/push), then next hand |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valued.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Explanation of why the correct move is correct | Competitors show the right answer; few explain the reasoning. "A,7 vs 9: Hit because your soft 18 loses to dealer's likely 19" builds real understanding vs rote memorization | MEDIUM | Requires writing explanation text for each of the ~250 strategy cells. One-time content work, then static lookup. |
| Strategy chart with current hand highlighted | Visually locating your hand on the chart bridges abstract chart knowledge and in-game recognition. Only some competitors do this and it's consistently praised | MEDIUM | Highlight the specific row (player total) and column (dealer upcard) intersection on every hand |
| Weak spots breakdown by hand type | Show which hand categories (hard totals / soft totals / pairs) the user gets wrong most. Blackjackinfo.com does this and it's cited positively. Competitors that omit it feel less useful for targeted improvement | MEDIUM | Requires per-hand-type accuracy counters in localStorage |
| Persistent stats across sessions (localStorage) | Users want to see long-term improvement trends, not just this session. The project scope already targets this; most web trainers reset on page refresh | LOW | Store hand counts and correct counts by category in localStorage |
| Flagging most-missed specific hands | Beyond category breakdown, surface the exact hands (e.g., "A,7 vs 10" and "16 vs 10") the user gets wrong most. Competitor data shows these are universally hard hands — personalized flagging makes the trainer feel intelligent | MEDIUM | Store per-cell mistake counts (29 hard total rows × 10 upcard columns + soft + pairs). Manageable data size in localStorage |
| Smooth mode-switching (game ↔ drill) | Competitors rarely support both modes in one app. Offering both with easy switching lets users choose their practice style | LOW | Simple state toggle, UI adapts to mode |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Card counting trainer | Requested by enthusiasts; some competitors advertise it | Completely different skill, different UX, different feedback loop. Building it badly is worse than not having it. Competitors frequently ship this broken or half-done and receive negative reviews for it | Explicitly out of scope for v1. If added later, as a separate mode with dedicated UX. |
| Real money / chip betting simulation | Makes the game "feel real" | Shifts focus from strategy accuracy to bankroll variance. Users end up fixated on winning/losing chips rather than making correct decisions. Undermines the educational goal | Track accuracy, not money. Display session win/loss as context only if full game mode is active, never as the primary metric |
| Customizable rule sets (1-8 decks, S17/H17, etc.) | Power users want to match their home casino's exact rules | Multiplies strategy lookup complexity — each rule combination produces a different chart. For a personal trainer targeting standard Vegas rules, this is scope explosion with marginal value for the target audience | Lock to 6 deck, S17, DAS, no surrender for v1 as PROJECT.md specifies |
| Multiplayer / shared sessions | Friends want to compete | Real-time sync requires a backend. PROJECT.md explicitly rules this out. The added complexity dwarfs the feature value for a personal training tool | Each player trains independently using the same app |
| Accounts / cloud sync | Users want progress on multiple devices | Backend, auth, data schema migrations, security — all required. localStorage is sufficient for the target use case (personal + friends, same device) | localStorage with optional JSON export/import if multi-device becomes a genuine need |
| Undo button | Users want to reverse accidental clicks | Trains the wrong reflex — in a real casino, there's no undo. Instant decisions are part of the skill being built | Show the correct move prominently after each decision so the error is still learned, just not punished by a repeated hand |
| Surrender option | Some users expect all four actions | PROJECT.md explicitly excludes this for standard Vegas rules in scope. Including it without a rule-config system creates an inconsistent chart | Scope note: implement surrender when custom rules become a feature |

## Feature Dependencies

```
[Card deck + dealing logic]
    └──requires──> [Hit / Stand / Double / Split buttons] (can't offer actions without a valid hand state)
                       └──requires──> [Basic strategy lookup table] (correct/incorrect feedback needs the lookup)
                                          └──requires──> [Immediate feedback display]
                                          └──enhances──> [Strategy chart with hand highlight]
                                          └──enhances──> [Explanation of why]

[Basic strategy lookup table]
    └──requires──> [Drill mode] (needs the same lookup)
    └──requires──> [Full game mode] (same lookup, extended game loop)

[Session accuracy counter]
    └──requires──> [Immediate feedback display] (must know correct/incorrect to count)
    └──enhances──> [Weak spots breakdown] (must aggregate per hand type)
                       └──enhances──> [Most-missed hands flagging] (per-cell mistake counts)

[Drill mode] ──conflicts──> [Full game mode] (only one active at a time, mode toggle required)

[Persistent stats (localStorage)]
    └──requires──> [Session accuracy counter] (must have session data to persist)
    └──requires──> [Weak spots breakdown] (persisted per-category counts are the feature)
```

### Dependency Notes

- **Card dealing requires a valid game state model:** Splitting creates up to 4 simultaneous hands. The hand model must handle this before split actions can be enabled.
- **Strategy chart highlight requires the lookup:** The same lookup used for correct/incorrect feedback determines which cell to highlight — the two features share the same data path.
- **Weak spots requires per-category counting:** Can't show "you miss soft totals most" without tracking accuracy separately for hard totals, soft totals, and pairs across sessions.
- **Drill mode and full game mode conflict on UI layout:** Drill mode shows no chip/balance display, no dealer reveal sequence, no win/loss outcome — they share the hand display but diverge on everything after the first decision.

## MVP Definition

### Launch With (v1)

Minimum viable product — what's needed to validate the concept.

- [ ] Card dealing and hand display — without a hand to act on, there's no product
- [ ] Hit / Stand / Double / Split buttons with contextual enable/disable — the four actions are the interaction surface
- [ ] Basic strategy lookup (6-deck S17 DAS, hard totals + soft totals + pairs) — core correctness engine
- [ ] Immediate correct/incorrect feedback + what the correct move was — required for learning; every competitor has this
- [ ] Strategy chart visible and accessible during play — expected by users as a reference
- [ ] Strategy chart with current hand highlighted — strong differentiator, low marginal cost once chart is rendered
- [ ] Explanation of why the correct move is correct — the clearest differentiator; no extra infrastructure needed, only content
- [ ] Drill mode — fastest way to build strategy knowledge; lower implementation cost than full game mode
- [ ] Full game mode with dealer reveal and outcome — expected for users who want full simulation
- [ ] Session accuracy stats (hands played, % correct) — table stakes; users expect a score

### Add After Validation (v1.x)

Features to add once core is working.

- [ ] Persistent stats across sessions (localStorage) — add when users return for multiple sessions and ask "where did my progress go?"
- [ ] Weak spots breakdown by hand category (hard / soft / pairs) — add once users have enough hands to have meaningful weak spots
- [ ] Most-missed hands flagging — natural extension of weak spots tracking; add alongside it

### Future Consideration (v2+)

Features to defer until product-market fit is established.

- [ ] Custom rule configurations — only worth building if users are practicing at casinos with non-standard rules and explicitly request it
- [ ] Card counting trainer — separate product scope, high complexity, high risk of shipping poorly

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Card dealing + hand display | HIGH | LOW | P1 |
| Hit / Stand / Double / Split | HIGH | LOW | P1 |
| Basic strategy lookup | HIGH | LOW | P1 |
| Immediate correct/incorrect feedback | HIGH | LOW | P1 |
| Show correct move when wrong | HIGH | LOW | P1 |
| Session accuracy % | HIGH | LOW | P1 |
| Strategy chart reference | HIGH | MEDIUM | P1 |
| Strategy chart hand highlight | HIGH | MEDIUM | P1 |
| Explanation of why correct | HIGH | MEDIUM (content) | P1 |
| Drill mode | HIGH | MEDIUM | P1 |
| Full game mode | HIGH | MEDIUM | P1 |
| Mode switching (game ↔ drill) | MEDIUM | LOW | P1 |
| Persistent stats (localStorage) | MEDIUM | LOW | P2 |
| Weak spots by hand type | MEDIUM | MEDIUM | P2 |
| Most-missed hands flagging | MEDIUM | MEDIUM | P2 |
| Card counting trainer | LOW | HIGH | P3 |
| Custom rule configurations | LOW | HIGH | P3 |

**Priority key:**
- P1: Must have for launch
- P2: Should have, add when possible
- P3: Nice to have, future consideration

## Competitor Feature Analysis

| Feature | blackjack-trainer.net | blackjackinfo.com | 21count.com | Our Approach |
|---------|----------------------|-------------------|-------------|--------------|
| Correct/incorrect feedback | Yes | Yes | Yes | Yes — table stakes |
| Show correct move when wrong | Yes | Yes | Yes | Yes |
| Explanation of why | Partial | Partial | No | Yes — full explanation per hand, key differentiator |
| Strategy chart reference | Yes (updates per rules) | Yes | No (quick reference guide only) | Yes |
| Chart highlights current hand | Not observed | Not observed | No | Yes — differentiator |
| Drill mode | Yes (hand type filters) | Yes | Yes | Yes |
| Full game mode | Yes | Yes | No | Yes |
| Accuracy % per session | Yes | Yes | Yes | Yes |
| Weak spots by hand type | No | Yes (detailed) | No | Yes (v1.x) |
| Per-hand mistake frequency | Yes (aggregate data) | Yes | No | Yes (v1.x) |
| Persistent stats | Yes | Yes | Yes (with save) | Yes via localStorage |
| Custom rule configurations | Yes (7 variables) | Yes | No | No — locked to Vegas rules |
| Card counting mode | Some products | No | No | No — explicitly out of scope |
| Ad-free | Paid tier | No | Yes | Yes — personal tool, no ads |
| No account required | Yes | Yes | Yes | Yes |

## Sources

- [blackjack-trainer.net](https://blackjack-trainer.net/) — competitor feature analysis (fetched 2026-04-27)
- [blackjackinfo.com Strategy Trainer](https://www.blackjackinfo.com/blackjackinfo-blackjack-strategy-trainer/) — competitor feature analysis (fetched 2026-04-27)
- [21count.com Basic Strategy Trainer](https://www.21count.com/basic_strategy_trainer) — competitor feature analysis (fetched 2026-04-27)
- [Blackjackinfo community feedback thread](https://www.blackjackinfo.com/community/threads/blackjack-strategy-trainer-v2-feedback.56602/) — user feature requests (fetched 2026-04-27)
- [WebSearch: blackjack trainer app user wants 2025](https://www.mobileappdaily.com/product-review/blackjack-trainer-app) — user reviews and frustrations (MEDIUM confidence, multiple sources agree)
- [WebSearch: blackjack trainer strategy chart highlight feedback](https://casinointellect.com/blackjack-strategy-trainer/) — UX patterns (MEDIUM confidence)
- Competitor complaint patterns from Google Play and App Store reviews — sourced via WebSearch queries (MEDIUM confidence, multiple reviews consistent)

---
*Feature research for: Blackjack basic strategy trainer web app*
*Researched: 2026-04-27*
