import { describe, it, expect } from 'vitest';
import { getCorrectAction } from '../strategy';
import type { Rank, Suit } from '../card';

/** Helper: create a card with default suit 'hearts' */
function card(rank: Rank, suit: Suit = 'hearts') {
  return { suit, rank };
}

describe('getCorrectAction — hard totals', () => {
  it('Hard 16 vs dealer 10 = H', () => {
    // 10 + 6 = Hard 16
    expect(getCorrectAction([card('10'), card('6')], card('10', 'spades'))).toBe('H');
  });

  it('Hard 11 vs dealer A = H (S17-specific — not D like H17)', () => {
    // 7 + 4 = Hard 11
    expect(getCorrectAction([card('7'), card('4')], card('A', 'spades'))).toBe('H');
  });

  it('Hard 11 vs dealer 10 = D', () => {
    expect(getCorrectAction([card('7'), card('4')], card('10', 'spades'))).toBe('D');
  });

  it('Hard 12 vs dealer 4 = S', () => {
    expect(getCorrectAction([card('7'), card('5')], card('4', 'spades'))).toBe('S');
  });

  it('Hard 12 vs dealer 3 = H', () => {
    expect(getCorrectAction([card('7'), card('5')], card('3', 'spades'))).toBe('H');
  });

  it('Hard 5 vs dealer 10 = H (low clamp)', () => {
    // 2 + 3 = Hard 5
    expect(getCorrectAction([card('2'), card('3')], card('10', 'spades'))).toBe('H');
  });
});

describe('getCorrectAction — soft totals', () => {
  it('Soft 18 (A+7) vs dealer 9 = H', () => {
    expect(getCorrectAction([card('A'), card('7')], card('9', 'spades'))).toBe('H');
  });

  it('Soft 18 (A+7) vs dealer 6 = D', () => {
    expect(getCorrectAction([card('A'), card('7')], card('6', 'spades'))).toBe('D');
  });

  it('Soft 18 (A+7) vs dealer 7 = S', () => {
    expect(getCorrectAction([card('A'), card('7')], card('7', 'spades'))).toBe('S');
  });

  it('Soft 13 (A+2) vs dealer 5 = D', () => {
    expect(getCorrectAction([card('A'), card('2')], card('5', 'spades'))).toBe('D');
  });
});

describe('getCorrectAction — pairs', () => {
  it('Pair of 8s vs dealer 10 = P (always split 8s)', () => {
    expect(getCorrectAction([card('8'), card('8')], card('10', 'spades'))).toBe('P');
  });

  it('Pair of 8s vs dealer A = P (always split 8s)', () => {
    expect(getCorrectAction([card('8'), card('8')], card('A', 'spades'))).toBe('P');
  });

  it('Pair of 5s vs dealer 6 = D (never split 5s — treated as hard 10)', () => {
    expect(getCorrectAction([card('5'), card('5')], card('6', 'spades'))).toBe('D');
  });

  it('Pair of As vs dealer 7 = P (always split aces)', () => {
    expect(getCorrectAction([card('A'), card('A')], card('7', 'spades'))).toBe('P');
  });

  it('Pair of As vs dealer A = P (always split aces)', () => {
    expect(getCorrectAction([card('A'), card('A')], card('A', 'spades'))).toBe('P');
  });

  it('Pair of 10s vs dealer 5 = S (never split 10s)', () => {
    expect(getCorrectAction([card('10'), card('10')], card('5', 'spades'))).toBe('S');
  });

  it('Pair of 9s vs dealer 7 = S (stand exception)', () => {
    expect(getCorrectAction([card('9'), card('9')], card('7', 'spades'))).toBe('S');
  });
});
