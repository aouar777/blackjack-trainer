import type { Card } from './card';
import { SUITS, RANKS } from './card';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Creates a shuffled shoe of numDecks standard 52-card decks (default: 6) */
export function createShoe(numDecks = 6): Card[] {
  const cards: Card[] = [];
  for (let d = 0; d < numDecks; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({ suit, rank });
      }
    }
  }
  return shuffle(cards);
}

/** Deals one card from the end of the shoe. Throws if shoe is empty. */
export function dealCard(shoe: Card[]): { card: Card; remainingShoe: Card[] } {
  if (shoe.length === 0) throw new Error('Shoe is empty');
  const card = shoe[shoe.length - 1];
  return { card, remainingShoe: shoe.slice(0, -1) };
}
