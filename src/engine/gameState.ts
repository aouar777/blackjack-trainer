import type { Card } from './card';
import { calculateTotal, isNatural } from './hand';
import { dealCard, createShoe } from './deck';

// Player action type (distinct from strategy Action)
export type PlayerAction = 'hit' | 'stand' | 'double' | 'split';

export interface Hand {
  cards: Card[];
  bet?: number;
  splitAce: boolean; // True for hands created by splitting aces — no-hit, no-re-split
}

export type GamePhase = 'idle' | 'dealing' | 'player_turn' | 'dealer_turn' | 'resolving';

export type HandOutcome =
  | 'player_blackjack'
  | 'dealer_blackjack'
  | 'push'
  | 'player_win'
  | 'dealer_win'
  | 'player_bust';

export interface GameState {
  phase: GamePhase;
  shoe: Card[];
  playerHands: Hand[];
  activeHandIndex: number;
  dealerHand: Hand;
  dealerHoleCardRevealed: boolean;
  outcomes: (HandOutcome | null)[];
}

/** Create a fresh game state with a new shuffled shoe */
export function createInitialState(): GameState {
  return {
    phase: 'idle',
    shoe: createShoe(),
    playerHands: [],
    activeHandIndex: 0,
    dealerHand: { cards: [], splitAce: false },
    dealerHoleCardRevealed: false,
    outcomes: [],
  };
}

/** Deal initial 2 cards to player and 2 to dealer; refresh shoe if < 52 cards remain */
export function dealHand(state: GameState): GameState {
  let shoe = state.shoe.length < 52 ? createShoe() : state.shoe;

  // Deal: player card 1, dealer card 1, player card 2, dealer card 2
  let result = dealCard(shoe);
  const playerCard1 = result.card;
  shoe = result.remainingShoe;

  result = dealCard(shoe);
  const dealerCard1 = result.card;
  shoe = result.remainingShoe;

  result = dealCard(shoe);
  const playerCard2 = result.card;
  shoe = result.remainingShoe;

  result = dealCard(shoe);
  const dealerCard2 = result.card;
  shoe = result.remainingShoe;

  return {
    ...state,
    phase: 'dealing',
    shoe,
    playerHands: [{ cards: [playerCard1, playerCard2], splitAce: false }],
    activeHandIndex: 0,
    dealerHand: { cards: [dealerCard1, dealerCard2], splitAce: false },
    dealerHoleCardRevealed: false,
    outcomes: [null],
  };
}

/**
 * Check for naturals immediately after deal.
 * Player natural is checked first. Dealer natural only checked if player has no natural.
 * Transitions to 'resolving' if any natural exists, otherwise 'player_turn'.
 */
export function afterDeal(state: GameState): GameState {
  const playerCards = state.playerHands[0].cards;
  const dealerCards = state.dealerHand.cards;

  // Player natural check first
  if (isNatural(playerCards)) {
    const dealerAlsoNatural = isNatural(dealerCards);
    const outcome: HandOutcome = dealerAlsoNatural ? 'push' : 'player_blackjack';
    return {
      ...state,
      phase: 'resolving',
      dealerHoleCardRevealed: true,
      outcomes: [outcome],
    };
  }

  // Dealer may have natural — peek only if upcard is A or 10-value
  const dealerUpcard = dealerCards[0];
  const dealerUpcardIsAceOr10 =
    dealerUpcard.rank === 'A' || ['10', 'J', 'Q', 'K'].includes(dealerUpcard.rank);

  if (dealerUpcardIsAceOr10 && isNatural(dealerCards)) {
    return {
      ...state,
      phase: 'resolving',
      dealerHoleCardRevealed: true,
      outcomes: ['dealer_blackjack'],
    };
  }

  // No naturals — proceed to player turn
  return { ...state, phase: 'player_turn' };
}

/**
 * Returns available actions for the active hand in player_turn phase.
 * - Always: hit, stand (during player_turn)
 * - double: only on first 2 cards of a non-split-ace hand
 * - split: only on 2 cards of same rank, non-split-ace hand, and fewer than 4 total hands
 * - splitAce hand: no actions (auto-stand, one card dealt)
 */
export function getAvailableActions(state: GameState): PlayerAction[] {
  if (state.phase !== 'player_turn') return [];

  const hand = state.playerHands[state.activeHandIndex];
  if (!hand) return [];

  // Split ace hands receive exactly one card then auto-stand — no player actions
  if (hand.splitAce) return [];

  const actions: PlayerAction[] = ['hit', 'stand'];

  // Double only on first two cards of a non-split-ace hand
  if (hand.cards.length === 2) {
    actions.push('double');
  }

  // Split only on pair of same rank, 2 cards, non-split-ace, max 4 total hands
  if (
    hand.cards.length === 2 &&
    hand.cards[0].rank === hand.cards[1].rank &&
    state.playerHands.length < 4
  ) {
    actions.push('split');
  }

  return actions;
}

/** Deal one card to the active player hand; auto-stand on bust */
export function playerHit(state: GameState): GameState {
  const activeHand = state.playerHands[state.activeHandIndex];
  const { card, remainingShoe } = dealCard(state.shoe);
  const newCards = [...activeHand.cards, card];
  const { total } = calculateTotal(newCards);

  const updatedHands = state.playerHands.map((h, i) =>
    i === state.activeHandIndex ? { ...h, cards: newCards } : h
  );

  const newState: GameState = {
    ...state,
    shoe: remainingShoe,
    playerHands: updatedHands,
  };

  // Bust OR 21: auto-advance — no further player decision possible at 21
  if (total >= 21) {
    return advanceHand(newState);
  }

  return newState;
}

/** Stand the active hand and advance to next hand or dealer_turn */
export function playerStand(state: GameState): GameState {
  return advanceHand(state);
}

/** Deal exactly one card to active hand, then auto-stand */
export function playerDouble(state: GameState): GameState {
  const activeHand = state.playerHands[state.activeHandIndex];
  const { card, remainingShoe } = dealCard(state.shoe);
  const newCards = [...activeHand.cards, card];

  const updatedHands = state.playerHands.map((h, i) =>
    i === state.activeHandIndex ? { ...h, cards: newCards } : h
  );

  return advanceHand({
    ...state,
    shoe: remainingShoe,
    playerHands: updatedHands,
  });
}

/**
 * Split the active hand into two new hands, dealing one card to each.
 * If splitting aces: both hands marked splitAce=true and auto-advance past both.
 */
export function playerSplit(state: GameState): GameState {
  const activeHand = state.playerHands[state.activeHandIndex];
  const [card1, card2] = activeHand.cards;
  const isSplitAce = card1.rank === 'A';

  let shoe = state.shoe;

  // Deal one card to each new hand
  const { card: newCard1, remainingShoe: shoe1 } = dealCard(shoe);
  shoe = shoe1;
  const { card: newCard2, remainingShoe: shoe2 } = dealCard(shoe);
  shoe = shoe2;

  const hand1: Hand = { cards: [card1, newCard1], splitAce: isSplitAce };
  const hand2: Hand = { cards: [card2, newCard2], splitAce: isSplitAce };

  // Replace the split hand with two new hands, inserting at the active index
  const newHands = [
    ...state.playerHands.slice(0, state.activeHandIndex),
    hand1,
    hand2,
    ...state.playerHands.slice(state.activeHandIndex + 1),
  ];

  const newOutcomes: (HandOutcome | null)[] = [
    ...state.outcomes.slice(0, state.activeHandIndex),
    null,
    null,
    ...state.outcomes.slice(state.activeHandIndex + 1),
  ];

  const newState: GameState = {
    ...state,
    shoe,
    playerHands: newHands,
    activeHandIndex: state.activeHandIndex,
    outcomes: newOutcomes,
  };

  // Split aces: both hands are auto-stood (no player actions on split aces)
  if (isSplitAce) {
    // Advance past both split ace hands directly to dealer_turn
    let s = newState;
    // Advance past hand1 (activeHandIndex)
    s = advanceHand(s);
    // If still in player_turn, advance past hand2
    if (s.phase === 'player_turn' && s.playerHands[s.activeHandIndex]?.splitAce) {
      s = advanceHand(s);
    }
    return s;
  }

  return newState;
}

/**
 * Reveal dealer hole card and execute dealer draw rules (S17 — stand on soft 17).
 * Transitions to 'resolving'.
 */
export function dealerPlay(state: GameState): GameState {
  let dealerCards = [...state.dealerHand.cards];
  let shoe = state.shoe;

  // S17: dealer hits while total < 17 (stands on soft 17)
  let { total } = calculateTotal(dealerCards);
  while (total < 17) {
    const { card, remainingShoe } = dealCard(shoe);
    dealerCards = [...dealerCards, card];
    shoe = remainingShoe;
    total = calculateTotal(dealerCards).total;
  }

  return {
    ...state,
    shoe,
    dealerHand: { ...state.dealerHand, cards: dealerCards },
    dealerHoleCardRevealed: true,
    phase: 'resolving',
  };
}

/** S17 rule: dealer must draw if total < 17. Stands on soft 17. */
export function dealerShouldHit(state: GameState): boolean {
  const { total } = calculateTotal(state.dealerHand.cards);
  return total < 17;
}

/**
 * Deal exactly ONE card to the dealer hand. Does NOT change phase or resolve
 * outcomes. Caller is responsible for iterating via dealerShouldHit and for
 * setting dealerHoleCardRevealed at the start of the dealer reveal.
 */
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

/** Compare each player hand to dealer, set outcomes array */
export function resolveOutcomes(state: GameState): GameState {
  const dealerTotal = calculateTotal(state.dealerHand.cards).total;
  const dealerBust = dealerTotal > 21;

  const outcomes: HandOutcome[] = state.playerHands.map((hand) => {
    const { total: playerTotal } = calculateTotal(hand.cards);

    if (playerTotal > 21) return 'player_bust'; // dealer_win effectively
    if (dealerBust) return 'player_win';
    if (playerTotal > dealerTotal) return 'player_win';
    if (playerTotal < dealerTotal) return 'dealer_win';
    return 'push';
  });

  return {
    ...state,
    phase: 'resolving',
    outcomes,
  };
}

// --- Internal helper ---

/**
 * Advance activeHandIndex to the next hand.
 * If all hands are played (or next hand is a splitAce that auto-stands),
 * transition to 'dealer_turn'.
 */
function advanceHand(state: GameState): GameState {
  const nextIndex = state.activeHandIndex + 1;

  if (nextIndex >= state.playerHands.length) {
    // All hands played — dealer's turn
    return { ...state, activeHandIndex: nextIndex, phase: 'dealer_turn' };
  }

  return { ...state, activeHandIndex: nextIndex };
}
