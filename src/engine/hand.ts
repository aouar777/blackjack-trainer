import type { Card } from './card';
import { cardValue } from './card';

export interface HandTotal {
  total: number;
  isSoft: boolean;
}

/** Computes the best blackjack total for a set of cards. Aces start as 11 and
 *  are reduced to 1 (subtract 10) one at a time while total > 21.
 *  isSoft is true if at least one ace is still counted as 11. */
export function calculateTotal(cards: Card[]): HandTotal {
  let total = 0;
  let softAces = 0; // aces currently counted as 11

  for (const card of cards) {
    if (card.rank === 'A') {
      total += 11;
      softAces += 1;
    } else {
      total += cardValue(card);
    }
  }

  while (total > 21 && softAces > 0) {
    total -= 10;
    softAces -= 1;
  }

  return { total, isSoft: softAces > 0 };
}

export type HandType = 'pair' | 'soft' | 'hard';

export interface HandClassification {
  type: HandType;
  playerTotal: number;
  isSoft: boolean;
}

/** Classifies the hand as a pair, soft, or hard.
 *  Pair: exactly 2 cards with the same rank.
 *  Soft: at least one ace still counting as 11.
 *  Hard: everything else. */
export function classifyHand(cards: Card[]): HandClassification {
  const { total, isSoft } = calculateTotal(cards);

  // Pair: exactly 2 cards of same rank
  if (cards.length === 2 && cards[0].rank === cards[1].rank) {
    return { type: 'pair', playerTotal: total, isSoft: false };
  }

  if (isSoft) {
    return { type: 'soft', playerTotal: total, isSoft: true };
  }

  return { type: 'hard', playerTotal: total, isSoft: false };
}

/** Returns true if the hand is a natural blackjack:
 *  exactly 2 cards where one is an ace and the other is a 10-value card. */
export function isNatural(cards: Card[]): boolean {
  if (cards.length !== 2) return false;
  const hasAce = cards.some(c => c.rank === 'A');
  const hasTenValue = cards.some(c => ['10', 'J', 'Q', 'K'].includes(c.rank));
  return hasAce && hasTenValue;
}
