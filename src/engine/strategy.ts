import type { Card, Rank } from './card';
import { classifyHand } from './hand';
import { hardTotals, softTotals, pairs } from '../data/basicStrategy';
import type { Action } from '../data/basicStrategy';

export type { Action };

/** Map dealer card rank to numeric lookup key */
function dealerKey(dealerUpcard: Card): number {
  if (dealerUpcard.rank === 'A') return 11;
  if (['J', 'Q', 'K'].includes(dealerUpcard.rank)) return 10;
  return parseInt(dealerUpcard.rank, 10);
}

/** Map paired card rank to numeric lookup key */
function pairKey(rank: Rank): number {
  if (rank === 'A') return 11;
  if (['J', 'Q', 'K'].includes(rank)) return 10;
  return parseInt(rank, 10);
}

/**
 * Returns the correct basic strategy action for the given player hand vs dealer upcard.
 *
 * NOTE: This function may return 'D' (Double) even when doubling is not contextually
 * available (e.g., after a hit). The caller is responsible for substituting 'H' when
 * double is unavailable. This keeps the strategy table pure and the caller context-aware.
 */
export function getCorrectAction(playerCards: Card[], dealerUpcard: Card): Action {
  const classification = classifyHand(playerCards);
  const dk = dealerKey(dealerUpcard);

  if (classification.type === 'pair') {
    const pk = pairKey(playerCards[0].rank);
    return pairs[pk][dk];
  }

  if (classification.type === 'soft') {
    return softTotals[classification.playerTotal][dk];
  }

  // Hard total — clamp to table range 5-21 (all below 5 hit, all above 21 stand)
  const clampedTotal = Math.min(Math.max(classification.playerTotal, 5), 21);
  return hardTotals[clampedTotal][dk];
}
