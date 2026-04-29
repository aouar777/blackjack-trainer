import { describe, it, expect } from 'vitest';
import type { Rank, Suit, Card } from '../card';
import type { Hand, GameState, GamePhase } from '../gameState';
import {
  createInitialState,
  dealHand,
  afterDeal,
  getAvailableActions,
  playerHit,
  playerStand,
  playerDouble,
  playerSplit,
  dealerPlay,
  resolveOutcomes,
  dealerShouldHit,
  dealerDrawOne,
} from '../gameState';
import { createShoe } from '../deck';

/** Helper: create a Card */
function c(rank: Rank, suit: Suit = 'hearts'): Card {
  return { suit, rank };
}

/** Helper: create a Hand */
function hand(cards: Card[], splitAce = false): Hand {
  return { cards, splitAce };
}

/** Helper: create a valid GameState with sensible defaults */
function makeState(overrides: Partial<GameState> = {}): GameState {
  return {
    phase: 'player_turn',
    shoe: createShoe(),
    playerHands: [hand([c('9'), c('8')])],
    activeHandIndex: 0,
    dealerHand: hand([c('5'), c('3')]),
    dealerHoleCardRevealed: false,
    outcomes: [null],
    ...overrides,
  };
}

// ============================================================
// createInitialState
// ============================================================
describe('createInitialState', () => {
  it('creates state with idle phase and 312-card shoe', () => {
    const state = createInitialState();
    expect(state.phase).toBe('idle');
    expect(state.shoe.length).toBe(312);
    expect(state.playerHands).toHaveLength(0);
  });
});

// ============================================================
// dealHand
// ============================================================
describe('dealHand', () => {
  it('deals 2 cards to player and 2 cards to dealer', () => {
    const initial = createInitialState();
    const state = dealHand(initial);
    expect(state.playerHands).toHaveLength(1);
    expect(state.playerHands[0].cards).toHaveLength(2);
    expect(state.dealerHand.cards).toHaveLength(2);
    expect(state.phase).toBe('dealing');
  });

  it('reduces shoe by 4 cards after deal', () => {
    const initial = createInitialState();
    const state = dealHand(initial);
    expect(state.shoe.length).toBe(308); // 312 - 4
  });

  it('creates fresh shoe if shoe has fewer than 52 cards', () => {
    const thinShoe = createShoe().slice(0, 10); // only 10 cards
    const state = makeState({ phase: 'idle', shoe: thinShoe, playerHands: [] });
    const dealt = dealHand(state);
    // Should have created new shoe and dealt 4
    expect(dealt.shoe.length).toBe(308);
  });
});

// ============================================================
// afterDeal — natural detection
// ============================================================
describe('afterDeal — natural detection', () => {
  it('player A+K vs dealer 5+3: player_blackjack, phase=resolving', () => {
    const state = makeState({
      phase: 'dealing',
      playerHands: [hand([c('A'), c('K')])],
      dealerHand: hand([c('5'), c('3')]),
    });
    const result = afterDeal(state);
    expect(result.phase).toBe('resolving');
    expect(result.outcomes[0]).toBe('player_blackjack');
    expect(result.dealerHoleCardRevealed).toBe(true);
  });

  it('dealer A+K vs player 9+8: dealer_blackjack, phase=resolving', () => {
    const state = makeState({
      phase: 'dealing',
      playerHands: [hand([c('9'), c('8')])],
      dealerHand: hand([c('A'), c('K')]),
    });
    const result = afterDeal(state);
    expect(result.phase).toBe('resolving');
    expect(result.outcomes[0]).toBe('dealer_blackjack');
    expect(result.dealerHoleCardRevealed).toBe(true);
  });

  it('both A+K: push, phase=resolving', () => {
    const state = makeState({
      phase: 'dealing',
      playerHands: [hand([c('A'), c('K')])],
      dealerHand: hand([c('A'), c('K', 'spades')]),
    });
    const result = afterDeal(state);
    expect(result.phase).toBe('resolving');
    expect(result.outcomes[0]).toBe('push');
    expect(result.dealerHoleCardRevealed).toBe(true);
  });

  it('no naturals: phase=player_turn', () => {
    const state = makeState({
      phase: 'dealing',
      playerHands: [hand([c('9'), c('8')])],
      dealerHand: hand([c('5'), c('3')]),
    });
    const result = afterDeal(state);
    expect(result.phase).toBe('player_turn');
    expect(result.dealerHoleCardRevealed).toBe(false);
  });

  it('dealer shows 3 (not A/10-value) with A+K: no dealer natural detected (peek only on A or 10)', () => {
    // Dealer upcard is 3, hole is A — no peek unless upcard is A or 10-value
    // But dealer has A+K which IS a natural — however, upcard (first card) is 3
    const state = makeState({
      phase: 'dealing',
      playerHands: [hand([c('9'), c('8')])],
      dealerHand: hand([c('3'), c('A')]), // upcard=3, hole=A — natural but upcard not A/10
    });
    const result = afterDeal(state);
    // Per our peek rule: only peek if upcard is A or 10-value
    // c('3') is neither, so no dealer natural check
    expect(result.phase).toBe('player_turn');
  });
});

// ============================================================
// getAvailableActions
// ============================================================
describe('getAvailableActions', () => {
  it('2 cards, not a pair: [hit, stand, double]', () => {
    const state = makeState({
      playerHands: [hand([c('9'), c('8')])], // 9+8 = hard 17, not a pair
    });
    const actions = getAvailableActions(state);
    expect(actions).toContain('hit');
    expect(actions).toContain('stand');
    expect(actions).toContain('double');
    expect(actions).not.toContain('split');
  });

  it('2 cards of same rank: [hit, stand, double, split]', () => {
    const state = makeState({
      playerHands: [hand([c('8'), c('8')])],
    });
    const actions = getAvailableActions(state);
    expect(actions).toContain('hit');
    expect(actions).toContain('stand');
    expect(actions).toContain('double');
    expect(actions).toContain('split');
  });

  it('3+ cards: [hit, stand] only', () => {
    const state = makeState({
      playerHands: [hand([c('5'), c('6'), c('4')])],
    });
    const actions = getAvailableActions(state);
    expect(actions).toContain('hit');
    expect(actions).toContain('stand');
    expect(actions).not.toContain('double');
    expect(actions).not.toContain('split');
  });

  it('splitAce hand: [] (no actions — auto-stand)', () => {
    const state = makeState({
      playerHands: [hand([c('A'), c('7')], true)], // splitAce=true
    });
    const actions = getAvailableActions(state);
    expect(actions).toHaveLength(0);
  });

  it('phase is not player_turn: [] (no actions)', () => {
    const state = makeState({ phase: 'dealer_turn' as GamePhase });
    const actions = getAvailableActions(state);
    expect(actions).toHaveLength(0);
  });

  it('4 hands already (max splits): split not offered', () => {
    const state = makeState({
      playerHands: [
        hand([c('8'), c('8')]),
        hand([c('8'), c('K')]),
        hand([c('8'), c('5')]),
        hand([c('8'), c('2')]),
      ],
      outcomes: [null, null, null, null],
    });
    const actions = getAvailableActions(state);
    expect(actions).not.toContain('split');
  });
});

// ============================================================
// playerHit
// ============================================================
describe('playerHit', () => {
  it('adds a card to the active hand, stays in player_turn', () => {
    // Force shoe so next dealt card is '4' (5+6+4=15, stays in player_turn, no auto-advance).
    // dealCard pops from the END of the array, so append '4' as the last element.
    const state = makeState({
      shoe: [...createShoe().slice(1), c('4')],
      playerHands: [hand([c('5'), c('6')])], // hard 11
    });
    const result = playerHit(state);
    expect(result.playerHands[0].cards).toHaveLength(3);
    expect(result.phase).toBe('player_turn');
  });

  it('bust causes auto-advance to dealer_turn (only one hand)', () => {
    // 10 + 6 + 9 = 25 (bust). dealCard takes from end of shoe array.
    const state = makeState({
      shoe: [...createShoe().slice(1), c('9')], // force next dealt card to be 9 (at end)
      playerHands: [hand([c('10'), c('6')])], // hard 16
    });
    const result = playerHit(state);
    // total = 25, bust → advance to dealer_turn
    expect(result.phase).toBe('dealer_turn');
  });

  it('bust with multiple hands advances to next hand', () => {
    const state = makeState({
      shoe: [...createShoe().slice(1), c('9')], // force bust card at end (dealt first)
      playerHands: [hand([c('10'), c('6')]), hand([c('7'), c('8')])],
      outcomes: [null, null],
    });
    const result = playerHit(state);
    expect(result.activeHandIndex).toBe(1); // advanced to second hand
    expect(result.phase).toBe('player_turn');
  });

  it('playerHit auto-advances when total reaches exactly 21 (single hand → dealer_turn)', () => {
    // 10 + A = soft 21 — hitting soft-20 (A+9) or similar to reach 21 triggers auto-advance
    // Force next dealt card to be A: shoe[last] = A
    const state = makeState({
      shoe: [...createShoe().slice(1), c('A')], // force A dealt next
      playerHands: [hand([c('10'), c('J')])],   // hard 20 — hitting A pushes to soft 21
    });
    const result = playerHit(state);
    // total = 21 → auto-advance to dealer_turn (no further action possible)
    expect(result.phase).toBe('dealer_turn');
    expect(result.playerHands[0].cards).toHaveLength(3);
  });

  it('playerHit auto-advances when total is 21 with multiple hands (advances to next hand)', () => {
    // Player hits second card: 10 + A = soft 21 → advance to hand 2
    const state = makeState({
      shoe: [...createShoe().slice(1), c('A')],
      playerHands: [hand([c('10'), c('J')]), hand([c('7'), c('8')])],
      outcomes: [null, null],
    });
    const result = playerHit(state);
    // total = 21 → advance to the next split hand, not dealer_turn
    expect(result.activeHandIndex).toBe(1);
    expect(result.phase).toBe('player_turn');
  });

  it('split 10s — resulting hand with A dealt reaches 21 auto-advances to dealer_turn', () => {
    // Simulate post-split where activeHand is hand([10, A]) = soft 21
    // The 21 case is handled in playerHit via advanceHand
    // Here we replicate: player is on a split hand that just received an A and totals 21
    const state = makeState({
      shoe: [...createShoe().slice(1), c('A')], // next card = A
      playerHands: [hand([c('10'), c('10')])],  // 10+10=20; hitting yields 20+A=21 soft
      outcomes: [null],
    });
    const result = playerHit(state);
    // 10+10+A = soft 21 → auto-advance → dealer_turn
    expect(result.phase).toBe('dealer_turn');
  });
});

// ============================================================
// playerStand
// ============================================================
describe('playerStand', () => {
  it('advances activeHandIndex', () => {
    const state = makeState({
      playerHands: [hand([c('10'), c('8')]), hand([c('9'), c('7')])],
      outcomes: [null, null],
      activeHandIndex: 0,
    });
    const result = playerStand(state);
    expect(result.activeHandIndex).toBe(1);
    expect(result.phase).toBe('player_turn');
  });

  it('transitions to dealer_turn when last hand is stood', () => {
    const state = makeState({
      playerHands: [hand([c('10'), c('8')])],
      activeHandIndex: 0,
    });
    const result = playerStand(state);
    expect(result.phase).toBe('dealer_turn');
  });
});

// ============================================================
// playerDouble
// ============================================================
describe('playerDouble', () => {
  it('adds exactly one card, then auto-stands (transitions to dealer_turn)', () => {
    const state = makeState({
      playerHands: [hand([c('5'), c('6')])], // hard 11
    });
    const result = playerDouble(state);
    expect(result.playerHands[0].cards).toHaveLength(3);
    expect(result.phase).toBe('dealer_turn');
  });

  it('only adds one card even when total is low', () => {
    const state = makeState({
      playerHands: [hand([c('4'), c('3')])], // hard 7
    });
    const result = playerDouble(state);
    expect(result.playerHands[0].cards).toHaveLength(3);
  });
});

// ============================================================
// playerSplit
// ============================================================
describe('playerSplit — pair of 8s', () => {
  it('creates 2 hands from 1, each with 2 cards, activeHandIndex stays at 0', () => {
    const state = makeState({
      playerHands: [hand([c('8'), c('8')])],
    });
    const result = playerSplit(state);
    expect(result.playerHands).toHaveLength(2);
    expect(result.playerHands[0].cards).toHaveLength(2);
    expect(result.playerHands[1].cards).toHaveLength(2);
    // First split hand still has an 8
    expect(result.playerHands[0].cards[0].rank).toBe('8');
    expect(result.playerHands[1].cards[0].rank).toBe('8');
    expect(result.activeHandIndex).toBe(0);
    expect(result.phase).toBe('player_turn');
    expect(result.playerHands[0].splitAce).toBe(false);
  });
});

describe('playerSplit — pair of As (split aces)', () => {
  it('creates 2 hands, both marked splitAce=true, auto-advances to dealer_turn', () => {
    const state = makeState({
      playerHands: [hand([c('A'), c('A')])],
    });
    const result = playerSplit(state);
    expect(result.playerHands).toHaveLength(2);
    expect(result.playerHands[0].splitAce).toBe(true);
    expect(result.playerHands[1].splitAce).toBe(true);
    // Both hands receive one card each and auto-stand → dealer_turn
    expect(result.phase).toBe('dealer_turn');
  });

  it('split ace hands each have exactly 2 cards after split', () => {
    const state = makeState({
      playerHands: [hand([c('A'), c('A')])],
    });
    const result = playerSplit(state);
    expect(result.playerHands[0].cards).toHaveLength(2);
    expect(result.playerHands[1].cards).toHaveLength(2);
  });
});

// ============================================================
// dealerPlay — S17 rules
// ============================================================
describe('dealerPlay', () => {
  it('dealer with hard 16 hits until 17+', () => {
    // Force shoe: first card will be a 5 to push dealer from 16 to 21
    const state = makeState({
      phase: 'dealer_turn',
      dealerHand: hand([c('7'), c('9')]), // hard 16
      dealerHoleCardRevealed: false,
    });
    const result = dealerPlay(state);
    const total = result.dealerHand.cards.reduce((sum, card) => {
      const v = card.rank === 'A' ? 11 : ['J','Q','K'].includes(card.rank) ? 10 : parseInt(card.rank);
      return sum + v;
    }, 0);
    expect(total).toBeGreaterThanOrEqual(17);
    expect(result.phase).toBe('resolving');
    expect(result.dealerHoleCardRevealed).toBe(true);
  });

  it('dealer stands on soft 17 (A+6)', () => {
    const state = makeState({
      phase: 'dealer_turn',
      dealerHand: hand([c('A'), c('6')]), // soft 17
    });
    const result = dealerPlay(state);
    // S17: stand on soft 17 — should not draw another card
    expect(result.dealerHand.cards).toHaveLength(2);
    expect(result.phase).toBe('resolving');
  });

  it('dealer stands when already at hard 18', () => {
    const state = makeState({
      phase: 'dealer_turn',
      dealerHand: hand([c('9'), c('9')]), // hard 18
    });
    const result = dealerPlay(state);
    expect(result.dealerHand.cards).toHaveLength(2);
    expect(result.phase).toBe('resolving');
  });

  it('dealer with soft total below 17 (A+5) hits', () => {
    const state = makeState({
      phase: 'dealer_turn',
      dealerHand: hand([c('A'), c('5')]), // soft 16
    });
    const result = dealerPlay(state);
    // Must hit at least once
    expect(result.dealerHand.cards.length).toBeGreaterThan(2);
    expect(result.phase).toBe('resolving');
  });

  it('dealer stands on hard 17 (10+7) — S17 regression', () => {
    const state = makeState({
      phase: 'dealer_turn',
      dealerHand: hand([c('10'), c('7')]), // hard 17
    });
    const result = dealerPlay(state);
    // S17: hard 17 must NOT draw another card
    expect(result.dealerHand.cards).toHaveLength(2);
    expect(result.phase).toBe('resolving');
  });

  it('dealer keeps hitting hard 5 (2+3) until total reaches ≥17', () => {
    const state = makeState({
      phase: 'dealer_turn',
      dealerHand: hand([c('2'), c('3')]), // hard 5
    });
    const result = dealerPlay(state);
    const rawTotal = result.dealerHand.cards.reduce((sum, card) => {
      const v =
        card.rank === 'A' ? 11 : ['J', 'Q', 'K'].includes(card.rank) ? 10 : parseInt(card.rank);
      return sum + v;
    }, 0);
    // Dealer must have drawn at least one extra card and stopped at ≥17 (or bust)
    expect(result.dealerHand.cards.length).toBeGreaterThan(2);
    expect(rawTotal >= 17 || rawTotal > 21).toBe(true);
  });
});

// ============================================================
// resolveOutcomes
// ============================================================
describe('resolveOutcomes', () => {
  it('player 20 vs dealer 18: player_win', () => {
    const state = makeState({
      phase: 'resolving',
      playerHands: [hand([c('K'), c('10')])],  // 20
      dealerHand: hand([c('9'), c('9')]),        // 18
      dealerHoleCardRevealed: true,
    });
    const result = resolveOutcomes(state);
    expect(result.outcomes[0]).toBe('player_win');
  });

  it('player 18 vs dealer 20: dealer_win', () => {
    const state = makeState({
      phase: 'resolving',
      playerHands: [hand([c('9'), c('9')])],   // 18
      dealerHand: hand([c('K'), c('10')]),       // 20
      dealerHoleCardRevealed: true,
    });
    const result = resolveOutcomes(state);
    expect(result.outcomes[0]).toBe('dealer_win');
  });

  it('player 20 vs dealer 20: push', () => {
    const state = makeState({
      phase: 'resolving',
      playerHands: [hand([c('K'), c('10')])],   // 20
      dealerHand: hand([c('K', 'spades'), c('10', 'spades')]), // 20
      dealerHoleCardRevealed: true,
    });
    const result = resolveOutcomes(state);
    expect(result.outcomes[0]).toBe('push');
  });

  it('player bust (23) vs dealer 18: player_bust', () => {
    const state = makeState({
      phase: 'resolving',
      playerHands: [hand([c('K'), c('10'), c('3')])], // 23, busted
      dealerHand: hand([c('9'), c('9')]),              // 18
      dealerHoleCardRevealed: true,
    });
    const result = resolveOutcomes(state);
    expect(result.outcomes[0]).toBe('player_bust');
  });

  it('dealer bust, player 18: player_win', () => {
    const state = makeState({
      phase: 'resolving',
      playerHands: [hand([c('9'), c('9')])],           // 18
      dealerHand: hand([c('K'), c('7'), c('6')]),       // 23, busted
      dealerHoleCardRevealed: true,
    });
    const result = resolveOutcomes(state);
    expect(result.outcomes[0]).toBe('player_win');
  });

  it('multiple hands resolved independently', () => {
    const state = makeState({
      phase: 'resolving',
      playerHands: [
        hand([c('K'), c('10')]),    // 20, wins
        hand([c('6'), c('5')]),     // 11, loses (dealer has 18)
      ],
      dealerHand: hand([c('9'), c('9')]),  // 18
      dealerHoleCardRevealed: true,
      outcomes: [null, null],
    });
    const result = resolveOutcomes(state);
    expect(result.outcomes[0]).toBe('player_win');
    expect(result.outcomes[1]).toBe('dealer_win');
  });
});

// ============================================================
// Immutability
// ============================================================
describe('immutability', () => {
  it('playerHit does not mutate the original state', () => {
    const state = makeState({ playerHands: [hand([c('5'), c('6')])] });
    const originalLength = state.playerHands[0].cards.length;
    playerHit(state);
    expect(state.playerHands[0].cards.length).toBe(originalLength);
  });

  it('playerSplit does not mutate the original state', () => {
    const state = makeState({ playerHands: [hand([c('8'), c('8')])] });
    const originalCount = state.playerHands.length;
    playerSplit(state);
    expect(state.playerHands.length).toBe(originalCount);
  });
});

// ============================================================
// dealerDrawOne and dealerShouldHit
// ============================================================
describe('dealerDrawOne and dealerShouldHit', () => {
  it('dealerShouldHit returns true when total is 16 (9+7)', () => {
    const state = makeState({
      phase: 'dealer_turn',
      dealerHand: hand([c('9'), c('7')]), // hard 16
    });
    expect(dealerShouldHit(state)).toBe(true);
  });

  it('dealerShouldHit returns false when total is 17 (hard: 10+7)', () => {
    const state = makeState({
      phase: 'dealer_turn',
      dealerHand: hand([c('10'), c('7')]), // hard 17
    });
    expect(dealerShouldHit(state)).toBe(false);
  });

  it('dealerShouldHit returns false when total is 17 (soft: A+6) — S17 stands on soft 17', () => {
    const state = makeState({
      phase: 'dealer_turn',
      dealerHand: hand([c('A'), c('6')]), // soft 17
    });
    expect(dealerShouldHit(state)).toBe(false);
  });

  it('dealerShouldHit returns false when total is 21 (A+10)', () => {
    const state = makeState({
      phase: 'dealer_turn',
      dealerHand: hand([c('A'), c('10')]), // soft 21
    });
    expect(dealerShouldHit(state)).toBe(false);
  });

  it('dealerDrawOne adds exactly one card to dealerHand and shrinks shoe by 1', () => {
    const state = makeState({
      phase: 'dealer_turn',
      dealerHand: hand([c('5'), c('3')]), // 2 cards initially
    });
    const beforeHandLength = state.dealerHand.cards.length;
    const beforeShoeLength = state.shoe.length;
    const result = dealerDrawOne(state);
    expect(result.dealerHand.cards.length).toBe(beforeHandLength + 1);
    expect(result.shoe.length).toBe(beforeShoeLength - 1);
  });

  it('dealerDrawOne does NOT change phase or dealerHoleCardRevealed', () => {
    const state = makeState({
      phase: 'dealer_turn',
      dealerHand: hand([c('5'), c('3')]),
      dealerHoleCardRevealed: false,
    });
    const result = dealerDrawOne(state);
    expect(result.phase).toBe(state.phase);
    expect(result.dealerHoleCardRevealed).toBe(state.dealerHoleCardRevealed);
  });

  it('dealerDrawOne is referentially distinct (immutable update)', () => {
    const state = makeState({
      phase: 'dealer_turn',
      dealerHand: hand([c('5'), c('3')]),
    });
    const result = dealerDrawOne(state);
    expect(result).not.toBe(state);
    expect(result.dealerHand).not.toBe(state.dealerHand);
  });
});
