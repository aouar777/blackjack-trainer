# Pitfalls Research

**Domain:** Blackjack Trainer Web App (client-side, basic strategy focus)
**Researched:** 2026-04-27
**Confidence:** MEDIUM — game logic pitfalls from verified community reports; UX/localStorage pitfalls from multiple sources; some findings from single WebSearch sources only.

---

## Critical Pitfalls

### Pitfall 1: Incorrect Ace Counting — Hard vs Soft Total Confusion

**What goes wrong:**
The ace value flip (11 → 1 when busting) is implemented incorrectly. Common failures: multiple aces all counted as 11 simultaneously, failure to downgrade the ace when drawing a card pushes total over 21, or soft-total detection not propagating correctly to the strategy lookup.

**Why it happens:**
Developers track a single hand total integer rather than tracking which cards are in the hand. When bust prevention requires flipping an ace, the index of the ace card is lost, making it impossible to retroactively correct the value.

**How to avoid:**
Store hand as an array of card objects. Compute total via a function that: (1) sums all cards with aces as 1, (2) adds 10 once if at least one ace exists and the total stays ≤ 21. Expose `isSoft()` as a derived boolean from the hand array. Never store the current total as mutable state — recompute it.

**Warning signs:**
- Strategy lookup returns "hard 18" when player holds A+7 (soft 18)
- Player with A+A+9 shows total as 21 (should be 11 after two aces downgraded to 1)
- Doubling on soft 13 gets classified as a hard 13 decision

**Phase to address:**
Core game logic phase — before any UI or strategy lookup is built. The hand value computation function must have unit tests covering: A+A, A+A+A, A+7 (soft 18), A+7+5 (hard 13 after downgrade), and multiple aces with face cards.

---

### Pitfall 2: Strategy Lookup Table Not Matching the Declared Rule Set

**What goes wrong:**
The hardcoded strategy table reflects a different ruleset than what the app advertises. Common mismatches: using a generic chart that assumes H17 (dealer hits soft 17) when the project specifies S17, or using a chart that doesn't account for DAS (double after split) being allowed. Cells silently give wrong answers.

**Why it happens:**
Developers copy a "basic strategy chart" from the first result they find without verifying it matches their specific ruleset combination (6-deck + S17 + DAS). Charts differ in ~5-10 cells between H17 and S17, and in the pair-split rows with DAS vs no-DAS.

**How to avoid:**
Source the strategy table from a ruleset-specific generator. Wizard of Odds (wizardofodds.com) has a strategy engine for exact rule combinations. For this project (6-deck, S17, DAS, no surrender): the table must be sourced specifically for that combination, not adapted from another variant. Annotate each non-obvious cell with its source.

**Warning signs:**
- App recommends doubling soft 19 vs 6 (correct for H17, wrong for S17)
- App does not recommend doubling 11 vs Ace (correct for S17 in 6-deck games)
- Pair of 4s split recommendation differs from chart displayed to user

**Phase to address:**
Strategy lookup phase — build the lookup table from a canonical ruleset-specific source before wiring up feedback. Cross-check the table against at least two authoritative sources (blackjackinfo.com strategy engine and wizardofodds.com) for the exact 6-deck S17 DAS combination.

---

### Pitfall 3: Split Hand State Machine Is Incomplete

**What goes wrong:**
Splitting creates multiple active hands but the game treats them as a single hand. Issues: the app crashes or behaves incorrectly when splitting aces (which receive only one card each and cannot be re-split or hit), the active-hand pointer doesn't advance after standing on a split hand, or the strategy checker doesn't know which of the two hands is active.

**Why it happens:**
Initial implementation models game state as "one player hand." Splitting is bolted on as an afterthought by duplicating a variable rather than generalizing to a list of hands with an active-hand index.

**How to avoid:**
Model player state from the start as `hands: Hand[]` with `activeHandIndex: number`. Even when there is only one hand, this structure handles the split case without refactoring. Implement split as: (1) move second card to new Hand, (2) push new Hand into hands array, (3) deal one card to each. For split aces specifically: flag each resulting hand as `splitAce: true` to enforce no-hit and no-re-split restrictions.

**Warning signs:**
- Standing on first split hand doesn't advance to the second hand
- App allows hitting split aces
- Strategy feedback references the wrong hand's total when split is active
- Re-splitting aces is permitted (not standard Vegas rules)

**Phase to address:**
Core game logic phase — model the hand list structure before building UI. Add test cases for: split → stand → second hand plays, split aces receive exactly one card each, re-split aces blocked.

---

### Pitfall 4: Natural Blackjack Not Detected Before Player Acts

**What goes wrong:**
The app lets the player choose Hit/Stand/Double on an opening hand of 21 (A+10/face), or the dealer's blackjack isn't checked before the player takes actions, allowing illegal doubles/splits against a dealer blackjack.

**Why it happens:**
Deal logic and action-availability logic are written separately. Deal logic deals two cards; action logic checks validity without first asking "is this hand a natural?"

**How to avoid:**
After dealing initial hands, check: (1) Does player have blackjack? If yes, immediately compare with dealer — do not offer actions. (2) Does dealer upcard show A or 10-value? If yes, check dealer hole card for blackjack before offering player actions. If dealer has blackjack, resolve the hand (push if player also has blackjack, otherwise dealer wins) without player acting.

**Warning signs:**
- Player can hit or double on an opening 21
- Hand resolves as player win when dealer was dealt A+10 (actual dealer blackjack)
- Ties on blackjack are paid as a win instead of push

**Phase to address:**
Core game logic phase. Deal → check naturals → offer player actions must be an explicit sequential flow, not implicit. Test: player BJ vs dealer non-BJ, dealer BJ vs player non-BJ, both BJ (push), no BJ (normal play proceeds).

---

### Pitfall 5: Strategy Feedback and Drill Mode Classify Hands Inconsistently

**What goes wrong:**
The feedback message says "Correct" but the strategy chart highlights a different cell. Or: the drill correctly identifies the action, but the stat tracker increments the wrong bucket (e.g., logs a pair as a hard total). The strategy chart highlight and the text feedback reference different lookups.

**Why it happens:**
Feedback text, strategy chart highlight, and stat bucket each independently re-derive the hand category instead of sharing a single canonical classification function. Minor differences in implementation diverge over time.

**How to avoid:**
Extract a single `classifyHand(hand: Hand): HandClassification` function that returns `{ type: 'pair'|'soft'|'hard', playerTotal: number, dealerUpcard: number }`. Every consumer — feedback text, chart highlight, stat bucket — calls this one function. This is the single source of truth.

**Warning signs:**
- Chart highlights a row/column that doesn't match the feedback text
- Stats show zero errors in "pairs" category even after making pair errors
- Drill mode counts a soft-total error as a hard-total error

**Phase to address:**
Strategy lookup and feedback phase — design `classifyHand()` before wiring any UI. All downstream features consume it; none reimplement it.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Hardcode strategy table as a flat object literal | Fast to write | Untestable, no lineage to source, wrong cells hard to detect | Never — source from a ruleset-specific generator and add comments with source |
| Store hand total as an integer in state | Simpler initial model | Ace counting bugs, impossible to derive soft/hard correctly, split refactor required | Never — always store the card array |
| Single hand variable (not a list) | Less complexity upfront | Split logic requires full model refactor | Never — use `Hand[]` from the start even with one hand |
| Skip natural blackjack check in drill mode | Simpler drill flow | Drill can present 21 as a decision scenario, training the wrong behavior | Never — naturals are not decisions and must be excluded from drill |
| Write stat updates inline in game event handlers | Fast wiring | Stats accumulate in multiple places, drift from truth, hard to audit | Acceptable in MVP if stat logic is isolated behind a single `recordDecision()` call |
| No versioning on localStorage schema | Zero upfront work | Future schema changes corrupt existing user stats silently | Acceptable in early development; add version key before any public use |

---

## Integration Gotchas

This project has no external integrations (client-side only). The one quasi-integration is localStorage.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| localStorage — stats persistence | Writing the entire stats object on every key press (synchronous main thread block) | Debounce writes; only write after hand completion, not on every UI event |
| localStorage — schema evolution | Adding new stat fields directly to existing saved object without migration | Store a `schemaVersion` field; on load, migrate old shapes before using |
| localStorage — data corruption | Assuming `JSON.parse` always succeeds on read | Wrap in try/catch; on parse failure, reset stats to defaults rather than crashing |
| localStorage — first-run | Assuming stored data always exists | Always provide defaults: `const stats = JSON.parse(stored) ?? defaultStats` |

---

## Performance Traps

This is a client-side single-player app with no network calls. Performance concerns are narrow but real.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Recomputing strategy lookup on every render | Imperceptible at first; noticeable after 30+ minutes of drill | Memoize the lookup result keyed on `(playerTotal, dealerUpcard, handType)` | Not a real risk at this scale — but worth doing for clarity, not speed |
| Blocking localStorage write in tight drill loop | Drill feels sluggish; input lag on "next hand" | Debounce or write only at hand boundaries | With hundreds of hands in rapid drill mode |
| Storing full hand history in localStorage | Stats file grows unboundedly | Store aggregated counts only, not raw hand history | After ~10,000 hands stored individually |
| CSS animations blocking interaction | User clicks action button during card flip and nothing happens | Disable action buttons during animation; use `animationend` event to re-enable | Immediately, if animation is >300ms and buttons aren't disabled |

---

## Security Mistakes

This app stores no sensitive data. Security concerns are minimal but still worth noting.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Storing stats as-is without validation on load | Malformed or manually edited localStorage crashes the app on next load | Validate/sanitize loaded stats shape; fall back to defaults on invalid |
| No XSS consideration on explanation text | If explanation strings are ever dynamically constructed from user input (e.g., a future custom note), XSS becomes possible | Keep all explanation strings as static constants; never interpolate user-supplied data into innerHTML |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Feedback that only says "Wrong" without showing correct action | User knows they failed but doesn't learn what to do; defeats the trainer purpose | Always show the correct action and the reason, even on correct decisions (reinforce why it was right) |
| Strategy chart highlights the correct cell without explaining row/column context | Chart highlights a green cell but user doesn't know how to read the chart | Add axis labels; on highlight, show "Player 16 vs Dealer 10 → Stand" as text |
| Drill mode deals naturals as decisions | User is trained to "decide" on a 21, which is impossible in real play | Filter naturals out of drill mode; deal only hands where a real decision exists |
| No visual distinction between soft and hard totals | User with A+7 doesn't realize it's a different strategic situation than 8+10 | Display "Soft 18" vs "Hard 18" explicitly on the hand |
| Accuracy stats shown without hand-type breakdown | "72% correct" is meaningless — user doesn't know if they're weak on pairs or soft totals | Show breakdown by hard totals / soft totals / pairs from the start |
| "Weak spots" shown before enough data exists | Showing weak spots after 5 hands creates false signal and erodes trust | Require minimum sample (e.g., 20 hands of a type) before surfacing it as a weak spot |
| Full game mode advances immediately to next hand on resolution | User has no time to absorb the outcome | Show result state for at least 1-2 seconds before dealing next hand; allow manual "next hand" progression |

---

## "Looks Done But Isn't" Checklist

- [ ] **Strategy table:** Verify each cell against wizardofodds.com 6-deck S17 DAS chart, not just visually against a generic chart image
- [ ] **Soft hand display:** Confirm "Soft 18" label appears when player holds A+7, not "18"
- [ ] **Split aces:** Confirm exactly one card is dealt to each split ace, no further hits allowed, no re-split allowed
- [ ] **Natural blackjack:** Confirm player cannot act when dealt A+10-value; confirm dealer BJ resolves before player actions when dealer shows A or 10
- [ ] **Push resolution:** Confirm ties pay nothing (not a win) and are recorded as pushes not losses
- [ ] **Drill mode naturals:** Confirm drill mode never presents a natural as a decision hand
- [ ] **Stats persistence:** Confirm stats survive page reload; confirm graceful handling of missing or corrupted localStorage key
- [ ] **Strategy chart highlight sync:** Confirm the highlighted cell matches the feedback text for every hand type — test at least one hard, one soft, one pair scenario
- [ ] **Double-after-split availability:** Confirm double is offered on non-ace split hands per DAS rules; confirm it is NOT offered after splitting aces
- [ ] **Dealer plays out correctly:** In full game mode, confirm dealer hits until 17+ (standing on soft 17), not just until hard 17

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Wrong strategy table cells discovered after build | MEDIUM | Correct the table; add regression test for each wrong cell; check if stats recorded under wrong feedback need a note to user |
| Ace counting bug discovered after stats accumulated | MEDIUM | Fix the computation function; stats recorded under wrong classifications cannot be corrected — consider offering a stats reset |
| Split state machine refactor needed post-UI build | HIGH | The hand model change ripples through all components that render hand state; best to write tests first, refactor model, then fix rendering |
| Natural blackjack check missing — discovered in testing | LOW | Add check in deal flow before exposing action buttons; straightforward fix if deal logic is isolated |
| localStorage schema broke existing saves | LOW–MEDIUM | Add migration on load for version mismatch; in worst case, clear and reset with user notice |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Ace counting / hard vs soft | Core game logic (first phase) | Unit tests: A+7=soft18, A+7+5=hard13, A+A+9=11 |
| Strategy table ruleset mismatch | Strategy lookup phase | Cross-check all 3 sub-tables (hard/soft/pair) against wizardofodds.com S17 6-deck |
| Split hand state machine incomplete | Core game logic (first phase) | Integration test: split → play first hand → second hand activates |
| Natural blackjack not checked | Core game logic (first phase) | Test: A+K dealt to player → no actions offered |
| Strategy feedback inconsistency | Strategy + feedback phase | Manual spot-check: 10 hands covering hard/soft/pair each verify chart+text+stat agree |
| Drill presenting naturals as decisions | Drill mode phase | Confirm over 100 generated drill hands: zero naturals appear |
| Stats missing hand-type breakdown | Stats phase | UI shows three separate accuracy numbers, not one aggregate |
| localStorage schema corruption | Stats phase (before any release) | Test: manually corrupt localStorage key → app loads with defaults, no crash |
| Animation blocking input | UI phase | Test: click action during card flip → button press is queued or ignored cleanly |

---

## Sources

- BlackjackInfo trainer bug reports via community threads: https://www.blackjackinfo.com/community/threads/6-deck-shoe-questions.59/
- Wizard of Odds strategy engine (ruleset-specific charts): https://wizardofodds.com/games/blackjack/strategy/4-decks/
- 21Count — JavaScript basic strategy implementation notes: https://www.21count.com/basic_strategy_js_code
- Wizard of Vegas community on trainer app bugs: https://wizardofvegas.com/forum/gambling/blackjack/41986-free-blackjack-trainer-on-ios-and-android-no-forced-ads-strategy-counting-training-simulations/
- Blackjack-strategy.co ruleset-specific charts: https://blackjack-strategy.co/blackjack-strategy-chart/blackjack-strategy-card-6-decks-pays-3-to-2-stand-17/
- HackerNoon — BlackJack Application with JavaScript (ace counting patterns): https://hackernoon.com/blackjack-application-with-javascript-2c76db51dea7
- RxDB article on localStorage pitfalls: https://rxdb.info/articles/localstorage.html
- Vegas Aces — blackjack strategy mistakes: https://www.vegas-aces.com/articles/blackjack-strategy-mistakes-that-cost-players-money
- Mobile App Daily — Blackjack Trainer App Review (real-world bug reports): https://www.mobileappdaily.com/product-review/blackjack-trainer-app

---
*Pitfalls research for: Blackjack Trainer Web App*
*Researched: 2026-04-27*
