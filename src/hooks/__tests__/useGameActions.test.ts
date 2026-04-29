import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import type { Rank, Suit, Card } from '../../engine/card'
import type { Hand, GameState } from '../../engine/gameState'
import { useGameStore } from '../../store/gameStore'
import { useGameActions, DEALER_HIT_DELAY_MS, DEALER_DRAW_DELAY_MS, cancelDealerTimer } from '../useGameActions'
import { createShoe } from '../../engine/deck'

// ---------------------------------------------------------------------------
// matchMedia stub — test environment is node (no window.matchMedia).
// We attach a minimal matchMedia to globalThis so prefersReducedMotion()
// returns false (no reduced-motion) during tests that exercise the timer path.
// ---------------------------------------------------------------------------
function stubMatchMedia(matches: boolean) {
  ;(globalThis as Record<string, unknown>).window = globalThis
  Object.defineProperty(globalThis, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockReturnValue({
      matches,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  })
}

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
    cancelDealerTimer()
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
  // (b) Stand on single hand → dealer_reveal immediately → dealer_play → outcome
  // -------------------------------------------------------------------------
  it('stand on last hand: gamePhase=dealer_reveal, then outcome after all timers', () => {
    vi.useFakeTimers()

    // Hard 17 vs dealer 6+Q(=16) — stand is the correct play
    // Dealer upcard=6, hole=Q → dealer has 16, will draw until ≥17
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

    // After DEALER_HIT_DELAY_MS: dealer_play begins and hole card revealed
    vi.advanceTimersByTime(DEALER_HIT_DELAY_MS)
    s = useGameStore.getState()
    expect(s.gamePhase).toBe('dealer_play')
    expect(s.gameState?.dealerHoleCardRevealed).toBe(true)

    // After all remaining timers run: outcome resolved
    vi.runAllTimers()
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

// ---------------------------------------------------------------------------
// Per-card dealer loop tests
// ---------------------------------------------------------------------------

describe('per-card dealer loop', () => {
  beforeEach(() => {
    useGameStore.setState({
      gamePhase: 'idle',
      gameState: null,
      feedbackHistory: [],
      lastFeedback: null,
    })
    // Stub matchMedia to return false (motion allowed) — node env has no window.matchMedia
    stubMatchMedia(false)
    vi.useFakeTimers()
  })

  afterEach(() => {
    cancelDealerTimer()
    vi.useRealTimers()
  })

  // ---------------------------------------------------------------------------
  // 1. After DEALER_HIT_DELAY_MS the gamePhase becomes 'dealer_play' and
  //    dealerHoleCardRevealed === true
  // ---------------------------------------------------------------------------
  it('submitAction(stand) → after DEALER_HIT_DELAY_MS gamePhase is dealer_play and hole card revealed', () => {
    // Player hard 18 vs dealer upcard 6, hole Q → dealer 16, will draw
    const gameState: GameState = {
      phase: 'player_turn',
      shoe: createShoe(),
      playerHands: [hand([c('9'), c('9')])],  // hard 18
      activeHandIndex: 0,
      dealerHand: hand([c('6'), c('Q')]),      // dealer 16
      dealerHoleCardRevealed: false,
      outcomes: [null],
    }
    useGameStore.setState({ gamePhase: 'player_turn', gameState })

    const { submitAction } = useGameActions()
    submitAction('stand')

    // Before timer fires: still dealer_reveal
    expect(useGameStore.getState().gamePhase).toBe('dealer_reveal')

    // Advance exactly DEALER_HIT_DELAY_MS
    vi.advanceTimersByTime(DEALER_HIT_DELAY_MS)

    const s = useGameStore.getState()
    expect(s.gamePhase).toBe('dealer_play')
    expect(s.gameState?.dealerHoleCardRevealed).toBe(true)
  })

  // ---------------------------------------------------------------------------
  // 2. Subsequent draws happen one at a time at DEALER_DRAW_DELAY_MS pacing
  // ---------------------------------------------------------------------------
  it('dealer draws one card at a time at DEALER_DRAW_DELAY_MS pacing', () => {
    // Force shoe: dealer draws a 5 (6+Q+5 = 21, stands). Shoe's last card = 5.
    // Dealer starts at 16 (6+Q), needs one more draw to reach 21.
    const shoe = [...createShoe().slice(1), c('5')] // forced: next dealt = 5
    const gameState: GameState = {
      phase: 'player_turn',
      shoe,
      playerHands: [hand([c('9'), c('9')])],  // hard 18
      activeHandIndex: 0,
      dealerHand: hand([c('6'), c('Q')]),      // dealer 16
      dealerHoleCardRevealed: false,
      outcomes: [null],
    }
    useGameStore.setState({ gamePhase: 'player_turn', gameState })

    const { submitAction } = useGameActions()
    submitAction('stand')

    // Advance through initial reveal pause → dealer_play
    vi.advanceTimersByTime(DEALER_HIT_DELAY_MS)
    expect(useGameStore.getState().gamePhase).toBe('dealer_play')
    const cardsAfterReveal = useGameStore.getState().gameState!.dealerHand.cards.length

    // Advance through one draw delay → dealer draws one card
    vi.advanceTimersByTime(DEALER_DRAW_DELAY_MS)
    const s = useGameStore.getState()
    // Dealer drew one card (5): 6+Q+5 = 21, should now be outcome
    expect(s.gameState!.dealerHand.cards.length).toBe(cardsAfterReveal + 1)
  })

  // ---------------------------------------------------------------------------
  // 3. Loop terminates by setting gamePhase to 'outcome' once dealer should not hit
  // ---------------------------------------------------------------------------
  it('loop terminates by setting gamePhase to outcome once dealer stands', () => {
    // Dealer starts at 17 (10+7) — should not hit, immediately resolves
    const gameState: GameState = {
      phase: 'player_turn',
      shoe: createShoe(),
      playerHands: [hand([c('9'), c('8')])],  // hard 17
      activeHandIndex: 0,
      dealerHand: hand([c('10'), c('7')]),     // dealer 17, stands immediately
      dealerHoleCardRevealed: false,
      outcomes: [null],
    }
    useGameStore.setState({ gamePhase: 'player_turn', gameState })

    const { submitAction } = useGameActions()
    submitAction('stand')

    // dealer_reveal immediately
    expect(useGameStore.getState().gamePhase).toBe('dealer_reveal')

    // After reveal pause → dealer_play → immediately resolves (no draws needed)
    vi.advanceTimersByTime(DEALER_HIT_DELAY_MS)
    const s = useGameStore.getState()
    expect(s.gamePhase).toBe('outcome')
    expect(s.gameState?.outcomes).toBeDefined()
    expect(s.gameState?.outcomes[0]).not.toBeNull()
  })

  // ---------------------------------------------------------------------------
  // 4. cancelDealerTimer() prevents pending draw from firing
  // ---------------------------------------------------------------------------
  it('cancelDealerTimer() prevents pending draw from firing', () => {
    // Dealer starts at 16 (6+Q), needs draws
    const gameState: GameState = {
      phase: 'player_turn',
      shoe: createShoe(),
      playerHands: [hand([c('9'), c('9')])],  // hard 18
      activeHandIndex: 0,
      dealerHand: hand([c('6'), c('Q')]),      // dealer 16
      dealerHoleCardRevealed: false,
      outcomes: [null],
    }
    useGameStore.setState({ gamePhase: 'player_turn', gameState })

    const { submitAction } = useGameActions()
    submitAction('stand')

    // Advance through initial pause → dealer_play
    vi.advanceTimersByTime(DEALER_HIT_DELAY_MS)
    expect(useGameStore.getState().gamePhase).toBe('dealer_play')

    // Snapshot state before cancel
    const phaseBeforeCancel = useGameStore.getState().gamePhase
    const cardCountBeforeCancel = useGameStore.getState().gameState!.dealerHand.cards.length

    // Cancel the pending draw timer
    cancelDealerTimer()

    // Advance time well past the draw delay — should not fire
    vi.runAllTimers()

    const sAfter = useGameStore.getState()
    // Phase and card count must be unchanged — timer was cancelled
    expect(sAfter.gamePhase).toBe(phaseBeforeCancel)
    expect(sAfter.gameState!.dealerHand.cards.length).toBe(cardCountBeforeCancel)
  })

  // ---------------------------------------------------------------------------
  // 5. Race guard: if gamePhase changes to 'idle' mid-loop, next callback no-ops
  // ---------------------------------------------------------------------------
  it('race guard: if gamePhase changes to idle mid-loop, the next draw no-ops', () => {
    // Dealer starts at 16 (6+Q), needs draws
    const gameState: GameState = {
      phase: 'player_turn',
      shoe: createShoe(),
      playerHands: [hand([c('9'), c('9')])],  // hard 18
      activeHandIndex: 0,
      dealerHand: hand([c('6'), c('Q')]),      // dealer 16
      dealerHoleCardRevealed: false,
      outcomes: [null],
    }
    useGameStore.setState({ gamePhase: 'player_turn', gameState })

    const { submitAction } = useGameActions()
    submitAction('stand')

    // Advance through initial pause → dealer_play, draw timer scheduled
    vi.advanceTimersByTime(DEALER_HIT_DELAY_MS)
    expect(useGameStore.getState().gamePhase).toBe('dealer_play')

    // Simulate mode switch: set gamePhase to 'idle' (race condition)
    useGameStore.setState({ gamePhase: 'idle' })

    // Snapshot dealer hand state
    const cardCountAfterOverride = useGameStore.getState().gameState!.dealerHand.cards.length

    // Let the scheduled draw timer fire — race guard should no-op it
    vi.runAllTimers()

    const sAfter = useGameStore.getState()
    // Phase still 'idle' — race guard prevented state from being overwritten
    expect(sAfter.gamePhase).toBe('idle')
    // Dealer hand unchanged — no card was drawn
    expect(sAfter.gameState!.dealerHand.cards.length).toBe(cardCountAfterOverride)
  })
})
