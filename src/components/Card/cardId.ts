import type { Card as CardType } from '../../engine/card'

const ids = new WeakMap<CardType, number>()
let next = 0

/**
 * Returns a stable numeric ID for a Card object.
 * Same object reference → same ID (persists across re-renders).
 * New object reference → new ID (fresh deal/hit creates fresh card objects).
 *
 * Use this as the React key for Card components so that:
 * - Newly dealt cards always mount fresh (card-deal-in animation fires).
 * - Existing cards keep their DOM node (no unwanted animation replay or flip flicker).
 */
export function cardId(card: CardType): number {
  let id = ids.get(card)
  if (id === undefined) {
    id = next++
    ids.set(card, id)
  }
  return id
}
