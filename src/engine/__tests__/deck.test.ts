import { describe, it, expect } from 'vitest';
import { createShoe, dealCard } from '../deck';
import { RANKS } from '../card';

describe('createShoe', () => {
  it('returns exactly 312 cards for a 6-deck shoe', () => {
    const shoe = createShoe(6);
    expect(shoe).toHaveLength(312);
  });

  it('returns exactly 52 cards for a 1-deck shoe', () => {
    const shoe = createShoe(1);
    expect(shoe).toHaveLength(52);
  });

  it('contains exactly 24 of each rank in a 6-deck shoe (6 decks x 4 suits)', () => {
    const shoe = createShoe(6);
    for (const rank of RANKS) {
      const count = shoe.filter(c => c.rank === rank).length;
      expect(count).toBe(24);
    }
  });

  it('produces different card orders on two separate calls (non-deterministic)', () => {
    const shoe1 = createShoe(6);
    const shoe2 = createShoe(6);
    // With 312 cards, the probability of an identical shuffle is astronomically small
    const identical = shoe1.every(
      (card, i) => card.rank === shoe2[i].rank && card.suit === shoe2[i].suit,
    );
    expect(identical).toBe(false);
  });
});

describe('dealCard', () => {
  it('returns the last card in the shoe', () => {
    const shoe = createShoe(1);
    const lastCard = shoe[shoe.length - 1];
    const { card } = dealCard(shoe);
    expect(card).toEqual(lastCard);
  });

  it('returns a remaining shoe with one fewer card', () => {
    const shoe = createShoe(1);
    const { remainingShoe } = dealCard(shoe);
    expect(remainingShoe).toHaveLength(shoe.length - 1);
  });

  it('does not mutate the original shoe', () => {
    const shoe = createShoe(1);
    const originalLength = shoe.length;
    dealCard(shoe);
    expect(shoe).toHaveLength(originalLength);
  });

  it('throws an error when the shoe is empty', () => {
    expect(() => dealCard([])).toThrow('Shoe is empty');
  });
});
