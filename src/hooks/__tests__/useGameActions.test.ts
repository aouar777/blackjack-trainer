import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import type { Rank, Suit, Card } from '../../engine/card'
import type { Hand, GameState } from '../../engine/gameState'
import { useGameStore } from '../../store/gameStore'
import { useGameActions, DEALER_HIT_DELAY_MS } from '../useGameActions'
import { createShoe } from '../../engine/deck'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function c(rank: Rank, suit: Suit = 'hearts'): Card {
  return { suit, rank }
}

function hand(cards: Card[], splitAce = false): Hand {
  return { cards, splitAce }
}

function makeState(overrides: Partial<GameState> = {}): GameState {
  return {
    phase: 'player_turn',
    shoe: createShoe(),
    playerHands: [hand([c('9'), c('8')])],
    activeHandIndex: 0,
    dealerHand: hand([c('5'), c('3')]),
    dealerHoleCardRevealed: false,
    outcomes: [null],
    ...overrides,
  }
}

const INITIAL_STORE = {
  gamePhase: 'idle' as const,
  gameState: null,
  feedbackHistory: [],
  lastFeedback: null,
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('useGameActions', () => {
  beforeEach(() => {
    useGameStore.setState(INITIAL_STORE)
    vi.useRealTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // -------------------------------------------------------------------------
  // (a) Natural short-circuit: submitAction is a no-op during 'natural' phase
  // -------------------------------------------------------------------------
  it('submitAction during gamePhase=natural is a no-op (state unchanged)', () => {
    // Seed the store as if a natural was already detected
    const naturalState = makeState({
      phase: 'resolving',
      playerHands: [hand([c('A'), c('K')])],
      dealerHand: hand([c('5'), c('3')]),
      dealerHoleCardRevealed: true,
      outcomes: ['player_blackjack'],
    })
    useGameStore.setState({ gamePhase: 'natural', gameState: naturalState })

    const { submitAction } = useGameActions()
    submitAction('hit')

    // State must be unchanged — still in 'natural', no feedback accumulated
    const s = useGameStore.getState()
    expect(s.gamePhase).toBe('natural')
    expect(s.feedbackHistory).toHaveLength(0)
    expect(s.lastFeedback).toBeNull()
  })

  // -------------------------------------------------------------------------
  // (b) Stand on single hand → dealer_reveal immediately → outcome after timer
  // -------------------------------------------------------------------------
  it('stand on last hand: gamePhase=dealer_reveal, then outcome after timer', () => {
    vi.useFakeTimers()

    // Hard 17 vs dealer 6 — stand is the correct play
    const gameState = makeState({
      phase: 'player_turn',
      playerHands: [hand([c('10'), c('7')])], // hard 17
      dealerHand: hand([c('6'), c('Q')]),
      outcomes: [null],
    })
    useGameStore.setState({ gamePhase: 'player_turn', gameState })

    const { submitAction } = useGameActions()
    submitAction('stand')

    // Immediately after stand: dealer_reveal
    let s = useGameStore.getState()
    expect(s.gamePhase).toBe('dealer_reveal')
    expect(s.feedbackHistory).toHaveLength(1)
    expect(s.lastFeedback?.playerAction).toBe('stand')

    // After delay passes: outcome resolved
    vi.advanceTimersByTime(DEALER_HIT_DELAY_MS + 100)
    s = useGameStore.getState()
    expect(s.gamePhase).toBe('outcome')
    expect(['player_win', 'push', 'dealer_win']).toContain(s.gameState?.outcomes[0])
    // feedbackHistory preserved through dealer sequence
    expect(s.feedbackHistory).toHaveLength(1)
  })

  // -------------------------------------------------------------------------
  // (c) Split scenario: stand on first of two hands advances to second hand
  // -------------------------------------------------------------------------
  it('stand on first split hand keeps gamePhase=player_turn at activeHandIndex=1', () => {
    // Simulate post-split state: two hands, activeHandIndex=0
    const gameState = makeState({
      phase: 'player_turn',
      playerHands: [
        hand([c('K'), c('5')]), // hard 15 — hand 0
        hand([c('K'), c('5')]), // hard 15 — hand 1
      ],
      activeHandIndex: 0,
      dealerHand: hand([c('6'), c('Q')]),
      outcomes: [null, null],
    })
    useGameStore.setState({ gamePhase: 'player_turn', gameState })

    const { submitAction } = useGameActions()
    submitAction('stand')

    const s = useGameStore.getState()
    // Still in player_turn because there is another hand to play
    expect(s.gamePhase).toBe('player_turn')
    expect(s.gameState?.activeHandIndex).toBe(1)
    expect(s.feedbackHistory).toHaveLength(1)
  })

  // -------------------------------------------------------------------------
  // (d) submitAction is a no-op outside player_turn
  // -------------------------------------------------------------------------
  it('submitAction during gamePhase=outcome is a no-op', () => {
    const outcomeState = makeState({
      phase: 'resolving',
      playerHands: [hand([c('10'), c('9')])],
      dealerHand: hand([c('6'), c('7'), c('8')]),
      dealerHoleCardRevealed: true,
      outcomes: ['player_win'],
    })
    useGameStore.setState({
      gamePhase: 'outcome',
      gameState: outcomeState,
      feedbackHistory: [],
      lastFeedback: null,
    })

    const { submitAction } = useGameActions()
    submitAction('hit')

    const s = useGameStore.getState()
    expect(s.gamePhase).toBe('outcome')
    expect(s.feedbackHistory).toHaveLength(0)
  })

  // -------------------------------------------------------------------------
  // (e) submitAction substitutes H for D when double is unavailable
  // -------------------------------------------------------------------------
  it('submitAction substitutes H for D when double unavailable (3-card hand)', () => {
    // Soft 18 (A+3+4) vs dealer 5: strategy says D, but double is unavailable on a 3-card hand.
    // Player hits — should be marked CORRECT because effectiveCorrect = H.
    const gameState = makeState({
      phase: 'player_turn',
      // 3-card hand: A+3+4 = soft 18 — no double allowed (getAvailableActions returns [hit,stand])
      playerHands: [hand([c('A'), c('3'), c('4')])],
      dealerHand: hand([c('5'), c('Q')]), // upcard = 5 → strategy softTotals[18][5] = D
      outcomes: [null],
    })
    useGameStore.setState({ gamePhase: 'player_turn', gameState })

    const { submitAction } = useGameActions()
    submitAction('hit')

    const s = useGameStore.getState()
    // Must be marked correct: hitting is the right substitute for D when double unavailable
    expect(s.lastFeedback?.isCorrect).toBe(true)
    expect(s.lastFeedback?.correctAction).toBe('H')
  })

  it('submitAction marks standing as wrong when double unavailable on 3-card soft 18 vs 5', () => {
    // Same scenario — standing should be WRONG (H is effective correct, not S)
    const gameState = makeState({
      phase: 'player_turn',
      playerHands: [hand([c('A'), c('3'), c('4')])], // soft 18, 3-card
      dealerHand: hand([c('5'), c('Q')]),
      outcomes: [null],
    })
    useGameStore.setState({ gamePhase: 'player_turn', gameState })

    const { submitAction } = useGameActions()
    submitAction('stand')

    const s = useGameStore.getState()
    expect(s.lastFeedback?.isCorrect).toBe(false)
    expect(s.lastFeedback?.correctAction).toBe('H')
  })

  // -------------------------------------------------------------------------
  // dealNext: natural hand sets gamePhase=natural
  // -------------------------------------------------------------------------
  it('dealNext sets gamePhase=natural when afterDeal detects a natural', () => {
    // Build a state where the shoe produces a natural on the next deal:
    // Inject [playerCard1=A, dealerCard1=5, playerCard2=K, dealerCard2=3, ...rest]
    // The shoe is dealt from the END of the array (dealCard pops last element)
    // Order dealt: shoe[last] = playerC1, shoe[last-1] = dealerC1, etc.
    const shoe = [
      ...createShoe().slice(4), // remaining shoe (won't be dealt in this test)
      c('3'),   // dealerCard2 (dealt 4th)
      c('K'),   // playerCard2 (dealt 3rd)
      c('5'),   // dealerCard1 (dealt 2nd)
      c('A'),   // playerCard1 (dealt 1st — popped last)
    ]
    useGameStore.setState({
      gamePhase: 'idle',
      gameState: {
        ...makeState({ phase: 'idle', playerHands: [], outcomes: [] }),
        shoe,
      },
    })

    const { dealNext } = useGameActions()
    dealNext()

    const s = useGameStore.getState()
    expect(s.gamePhase).toBe('natural')
    expect(s.gameState?.outcomes[0]).toBe('player_blackjack')
    expect(s.feedbackHistory).toHaveLength(0)
  })
})
