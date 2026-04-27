import type { Card } from '../engine/card';
import { classifyHand } from '../engine/hand';

export interface HighlightKey {
  tableType: 'hard' | 'soft' | 'pair';
  playerKey: number;  // row key in basicStrategy tables
  dealerKey: number;  // column key: 2-10, 11=Ace
}

/** Maps dealer card to numeric column key */
function dealerKeyNum(dealerUpcard: Card): number {
  if (dealerUpcard.rank === 'A') return 11;
  if (['J', 'Q', 'K'].includes(dealerUpcard.rank)) return 10;
  return parseInt(dealerUpcard.rank, 10);
}

/** Maps a card rank to numeric value for the pairs table */
function pairCardKey(card: Card): number {
  if (card.rank === 'A') return 11;
  if (['J', 'Q', 'K'].includes(card.rank)) return 10;
  return parseInt(card.rank, 10);
}

/**
 * Derives the highlight key for the strategy chart from player cards and dealer upcard.
 * The key identifies which cell in the basicStrategy tables corresponds to this hand.
 *
 * CRITICAL: For pairs, playerKey is the single-card value (not the pair total).
 * Pair of 5s -> playerKey=5 (not 10). This matches how `pairs` in basicStrategy.ts is indexed.
 */
export function getHighlightKey(playerCards: Card[], dealerUpcard: Card): HighlightKey {
  const classification = classifyHand(playerCards);
  const dealerKey = dealerKeyNum(dealerUpcard);

  if (classification.type === 'pair') {
    const playerKey = pairCardKey(playerCards[0]);
    return { tableType: 'pair', playerKey, dealerKey };
  }

  if (classification.type === 'soft') {
    return { tableType: 'soft', playerKey: classification.playerTotal, dealerKey };
  }

  // Hard — clamp to table range 5-21
  const playerKey = Math.min(Math.max(classification.playerTotal, 5), 21);
  return { tableType: 'hard', playerKey, dealerKey };
}
