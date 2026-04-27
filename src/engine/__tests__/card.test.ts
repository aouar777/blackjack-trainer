import { describe, it, expect } from 'vitest';
import { cardValue } from '../card';
import type { Card } from '../card';

function card(rank: Card['rank'], suit: Card['suit'] = 'hearts'): Card {
  return { rank, suit };
}

describe('cardValue', () => {
  it('returns 11 for Ace', () => {
    expect(cardValue(card('A'))).toBe(11);
  });

  it('returns 10 for Jack', () => {
    expect(cardValue(card('J'))).toBe(10);
  });

  it('returns 10 for Queen', () => {
    expect(cardValue(card('Q'))).toBe(10);
  });

  it('returns 10 for King', () => {
    expect(cardValue(card('K'))).toBe(10);
  });

  it('returns 10 for 10', () => {
    expect(cardValue(card('10'))).toBe(10);
  });

  it('returns pip value for 2', () => {
    expect(cardValue(card('2'))).toBe(2);
  });

  it('returns pip value for 5', () => {
    expect(cardValue(card('5'))).toBe(5);
  });

  it('returns pip value for 9', () => {
    expect(cardValue(card('9'))).toBe(9);
  });
});
