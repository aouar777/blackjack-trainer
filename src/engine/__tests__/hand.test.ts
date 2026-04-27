import { describe, it, expect } from 'vitest';
import { calculateTotal, classifyHand, isNatural } from '../hand';
import type { Card } from '../card';

function card(rank: Card['rank'], suit: Card['suit'] = 'hearts'): Card {
  return { rank, suit };
}

describe('calculateTotal', () => {
  it('A+7 = Soft 18', () => {
    expect(calculateTotal([card('A'), card('7')])).toEqual({ total: 18, isSoft: true });
  });

  it('A+7+5 = Hard 13 (ace downgraded)', () => {
    expect(calculateTotal([card('A'), card('7'), card('5')])).toEqual({ total: 13, isSoft: false });
  });

  it('A+A = Soft 12', () => {
    expect(calculateTotal([card('A'), card('A')])).toEqual({ total: 12, isSoft: true });
  });

  it('A+A+9 = Soft 21 (one ace still as 11)', () => {
    // A(11)+A(11)+9 = 31 -> reduce: 31-10=21, softAces=1 -> stop
    expect(calculateTotal([card('A'), card('A'), card('9')])).toEqual({ total: 21, isSoft: true });
  });

  it('A+A+A = 13, isSoft: true (one ace as 11)', () => {
    // A(11)+A(11)+A(11) = 33 -> 23 -> 13, softAces=1
    expect(calculateTotal([card('A'), card('A'), card('A')])).toEqual({ total: 13, isSoft: true });
  });

  it('A+K+5 = Hard 16', () => {
    expect(calculateTotal([card('A'), card('K'), card('5')])).toEqual({ total: 16, isSoft: false });
  });

  it('K+K = Hard 20', () => {
    expect(calculateTotal([card('K'), card('K')])).toEqual({ total: 20, isSoft: false });
  });
});

describe('classifyHand', () => {
  it('8+8 is a pair', () => {
    const result = classifyHand([card('8'), card('8')]);
    expect(result.type).toBe('pair');
  });

  it('A+7 is soft 18', () => {
    const result = classifyHand([card('A'), card('7')]);
    expect(result).toEqual({ type: 'soft', playerTotal: 18, isSoft: true });
  });

  it('K+7 is hard 17', () => {
    const result = classifyHand([card('K'), card('7')]);
    expect(result).toEqual({ type: 'hard', playerTotal: 17, isSoft: false });
  });

  it('J+Q is NOT a pair (different ranks, even though both 10-value)', () => {
    const result = classifyHand([card('J'), card('Q')]);
    // J !== Q, so NOT a pair — treated as hard 20
    expect(result.type).toBe('hard');
    expect(result.playerTotal).toBe(20);
  });

  it('A+A is classified as a pair (same rank)', () => {
    const result = classifyHand([card('A'), card('A')]);
    expect(result.type).toBe('pair');
  });
});

describe('isNatural', () => {
  it('A+K is a natural blackjack', () => {
    expect(isNatural([card('A'), card('K')])).toBe(true);
  });

  it('A+10 is a natural blackjack', () => {
    expect(isNatural([card('A'), card('10')])).toBe(true);
  });

  it('A+J is a natural blackjack', () => {
    expect(isNatural([card('A'), card('J')])).toBe(true);
  });

  it('A+9 is NOT a natural (9 is not 10-value)', () => {
    expect(isNatural([card('A'), card('9')])).toBe(false);
  });

  it('A+K+5 is NOT a natural (3 cards)', () => {
    expect(isNatural([card('A'), card('K'), card('5')])).toBe(false);
  });

  it('K+Q is NOT a natural (no ace)', () => {
    expect(isNatural([card('K'), card('Q')])).toBe(false);
  });
});
