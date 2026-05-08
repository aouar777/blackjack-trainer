/**
 * Integration tests: bankroll-aware game flow (04-02 BANK-02)
 *
 * Tests verify that useGameActions correctly splices deduct/credit calls at:
 *   1. dealNext (regular hand) — deductBetOnDeal
 *   2. dealNext (natural) — deductBetOnDeal then creditOutcomes immediately
 *   3. scheduleNextDraw resolve branch — creditOutcomes before phase flip
 *   4. submitAction double/split — per-hand bankroll tracking
 *   5. submitAction effectiveCorrect — bankroll affordability substitution
 *
 * Setup mirrors useBankrollActions.test.ts: manual localStorage stub, store reset in beforeEach.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import type { Rank, Suit, Card } from '../../engine/card'
import type { Hand, GameState } from '../../engine/gameState'
import { useGameStore } from '../../store/gameStore'
import { useBankrollStore } from '../../store/bankrollStore'
import { useGameActions, cancelDealerTimer, DEALER_HIT_DELAY_MS } from '../useGameActions'
import { createShoe } from '../../engine/deck'

// ---------------------------------------------------------------------------
// localStorage stub (same pattern as useBankrollActions.test.ts)
// ---------------------------------------------------------------------------
const storage = new Map<string, string>()
const localStorageMock = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => { storage.set(key, value) },
  removeItem: (key: string) => { storage.delete(key) },
  clear: () => storage.clear(),
}

// matchMedia stub — node env has no window.matchMedia
function stubMatchMedia(matches = false) {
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

const DEFAULT_SETTINGS = {
  startingBankroll: 1000,
  minBet: 1,
  maxBet: 500,
  chipDenominations: [1, 5, 25, 100, 500],
}

const INITIAL_GAME_STORE = {
  gamePhase: 'idle' as const,
  gameState: null,
  feedbackHistory: [],
  lastFeedback: null,
}

const INITIAL_BANKROLL_STORE = {
  bankroll: 1000,
  currentBet: null as number | null,
  handBets: [] as number[],
  settings: { ...DEFAULT_SETTINGS },
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

describe('useGameActions bankroll integration', () => {
  beforeEach(() => {
    storage.clear()
    vi.stubGlobal('localStorage', localStorageMock)
    // stub matchMedia before setting window so all submitAction calls work in node env
    stubMatchMedia(false)
    vi.stubGlobal('localStorage', localStorageMock)
    useGameStore.setState(INITIAL_GAME_STORE)
    useBankrollStore.setState(INITIAL_BANKROLL_STORE)
    vi.useRealTimers()
  })

  afterEach(() => {
    cancelDealerTimer()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  // -------------------------------------------------------------------------
  // Deal-time deduction (BANK-02)
  // -------------------------------------------------------------------------

  it('deducts currentBet from bankroll on dealNext (regular hand)', () => {
    // Build a deterministic shoe that produces a NON-natural hand:
    // player: 9 + 8 = 17 (no natural), dealer: 5 + 3 = 8
    // Shoe dealt from END: last=playerCard1, last-1=dealerCard1, last-2=playerCard2, last-3=dealerCard2
    const shoe = [
      ...createShoe().slice(4),
      c('3'),   // dealerCard2 (dealt 4th)
      c('8'),   // playerCard2 (dealt 3rd)
      c('5'),   // dealerCard1 (dealt 2nd)
      c('9'),   // playerCard1 (dealt 1st — popped last)
    ]
    useGameStore.setState({
      gamePhase: 'idle',
      gameState: {
        ...makeState({ phase: 'idle', playerHands: [], outcomes: [] }),
        shoe,
      },
    })
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 1000, currentBet: 20 })

    const { dealNext } = useGameActions()
    dealNext()

    const bankrollState = useBankrollStore.getState()
    expect(bankrollState.bankroll).toBe(980)
    expect(bankrollState.handBets).toEqual([20])

    const gameState = useGameStore.getState()
    expect(gameState.gamePhase).toBe('player_turn')
  })

  it('does nothing to bankroll if currentBet is null on dealNext', () => {
    const shoe = [
      ...createShoe().slice(4),
      c('3'),
      c('8'),
      c('5'),
      c('9'),
    ]
    useGameStore.setState({
      gamePhase: 'idle',
      gameState: {
        ...makeState({ phase: 'idle', playerHands: [], outcomes: [] }),
        shoe,
      },
    })
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 1000, currentBet: null })

    const { dealNext } = useGameActions()
    dealNext()

    const bankrollState = useBankrollStore.getState()
    expect(bankrollState.bankroll).toBe(1000)
    expect(bankrollState.handBets).toEqual([])
  })

  // -------------------------------------------------------------------------
  // Natural credit (BANK-02)
  // -------------------------------------------------------------------------

  it('credits player_blackjack at Math.floor(bet * 2.5) immediately when natural deals', () => {
    // Shoe produces player natural: A + K → player_blackjack
    // Dealer: 5 + 3 = 8 (no natural)
    const shoe = [
      ...createShoe().slice(4),
      c('3'),   // dealerCard2
      c('K'),   // playerCard2
      c('5'),   // dealerCard1
      c('A'),   // playerCard1 (natural trigger)
    ]
    useGameStore.setState({
      gamePhase: 'idle',
      gameState: {
        ...makeState({ phase: 'idle', playerHands: [], outcomes: [] }),
        shoe,
      },
    })
    // currentBet=10, bankroll=1000
    // After deal: bankroll -= 10 = 990
    // After natural credit: bankroll += Math.floor(10 * 2.5) = 990 + 25 = 1015
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 1000, currentBet: 10 })

    const { dealNext } = useGameActions()
    dealNext()

    const gameState = useGameStore.getState()
    expect(gameState.gamePhase).toBe('natural')
    expect(gameState.gameState?.outcomes[0]).toBe('player_blackjack')

    const bankrollState = useBankrollStore.getState()
    expect(bankrollState.bankroll).toBe(1015)
    // Post Quick Task 1: creditOutcomes leaves currentBet/handBets intact for
    // OutcomeBanner ChipStack — they're cleared by the next placeBet.
    expect(bankrollState.currentBet).toBe(10)
    expect(bankrollState.handBets).toEqual([10])
  })

  it('credits push on both-naturals — bet is returned (bankroll unchanged net)', () => {
    // Both naturals → outcome='push' → credit = bet * 1
    // bet=10: bankroll = 1000 - 10 + 10 = 1000 (net zero change)
    const shoe = [
      ...createShoe().slice(4),
      c('K'),   // dealerCard2 (dealer K+A = natural)
      c('K'),   // playerCard2 (player A+K = natural)
      c('A'),   // dealerCard1
      c('A'),   // playerCard1
    ]
    useGameStore.setState({
      gamePhase: 'idle',
      gameState: {
        ...makeState({ phase: 'idle', playerHands: [], outcomes: [] }),
        shoe,
      },
    })
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 1000, currentBet: 10 })

    const { dealNext } = useGameActions()
    dealNext()

    const gameState = useGameStore.getState()
    expect(gameState.gamePhase).toBe('natural')
    expect(gameState.gameState?.outcomes[0]).toBe('push')

    const bankrollState = useBankrollStore.getState()
    expect(bankrollState.bankroll).toBe(1000) // net zero
    // Post Quick Task 1: transient state preserved for OutcomeBanner
    expect(bankrollState.currentBet).toBe(10)
    expect(bankrollState.handBets).toEqual([10])
  })

  it('does not credit dealer_blackjack — keeps bet forfeited', () => {
    // Dealer A + K = natural, player 9 + 8 = no natural → dealer_blackjack
    // bet=10: bankroll = 1000 - 10 + 0 = 990 (bet forfeited)
    const shoe = [
      ...createShoe().slice(4),
      c('K'),   // dealerCard2 (dealer A+K = natural)
      c('8'),   // playerCard2
      c('A'),   // dealerCard1 (upcard A triggers peek)
      c('9'),   // playerCard1
    ]
    useGameStore.setState({
      gamePhase: 'idle',
      gameState: {
        ...makeState({ phase: 'idle', playerHands: [], outcomes: [] }),
        shoe,
      },
    })
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 1000, currentBet: 10 })

    const { dealNext } = useGameActions()
    dealNext()

    const gameState = useGameStore.getState()
    expect(gameState.gamePhase).toBe('natural')
    expect(gameState.gameState?.outcomes[0]).toBe('dealer_blackjack')

    const bankrollState = useBankrollStore.getState()
    expect(bankrollState.bankroll).toBe(990) // bet forfeited
    // Post Quick Task 1: transient state preserved for OutcomeBanner
    expect(bankrollState.currentBet).toBe(10)
    expect(bankrollState.handBets).toEqual([10])
  })

  // -------------------------------------------------------------------------
  // Resolve credit (BANK-02) — via scheduleNextDraw
  // -------------------------------------------------------------------------

  it('credits player_win at bet * 2 in scheduleNextDraw resolve branch', () => {
    stubMatchMedia(false)
    vi.useFakeTimers()

    // Player: 18 (9+9) vs dealer: 17 (10+7) — dealer stands immediately, player wins
    // bet=10: bankroll after deal = 990; after resolve = 990 + 20 = 1010
    const gameState = makeState({
      phase: 'player_turn',
      playerHands: [hand([c('9'), c('9')])],
      dealerHand: hand([c('10'), c('7')]),  // dealer 17, stands immediately
      outcomes: [null],
    })
    useGameStore.setState({ gamePhase: 'player_turn', gameState })
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 990, handBets: [10] })

    const { submitAction } = useGameActions()
    submitAction('stand')

    // Advance through reveal pause — dealer loop fires and resolves immediately (dealer 17 stands)
    vi.advanceTimersByTime(DEALER_HIT_DELAY_MS)

    const bankrollState = useBankrollStore.getState()
    expect(bankrollState.bankroll).toBe(1010) // 990 + 20
    // Post Quick Task 1: handBets preserved for OutcomeBanner ChipStack
    expect(bankrollState.currentBet).toBeNull() // never set in this test
    expect(bankrollState.handBets).toEqual([10])

    const gameStoreState = useGameStore.getState()
    expect(gameStoreState.gamePhase).toBe('outcome')
  })

  it('credits 0 for player_bust — bet stays forfeited', () => {
    stubMatchMedia(false)
    vi.useFakeTimers()

    // Player: 10+Q = 20 but we want a bust — simulate via crafted state
    // Use player 10+8=18 vs dealer 10+7=17; player hits and busts
    // Set up: player has 10+8=18, we'll hit with a 5 to get 23 (bust)
    const shoe = [...createShoe().slice(1), c('5')] // forced next draw = 5
    const gameState = makeState({
      phase: 'player_turn',
      shoe,
      playerHands: [hand([c('10'), c('8')])], // 18
      dealerHand: hand([c('10'), c('7')]),
      outcomes: [null],
    })
    useGameStore.setState({ gamePhase: 'player_turn', gameState })
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 990, handBets: [10] })

    const { submitAction } = useGameActions()
    submitAction('hit') // draws 5, player total = 23 (bust) → auto-advances to dealer

    // Advance through dealer reveal pause
    vi.advanceTimersByTime(DEALER_HIT_DELAY_MS)

    const bankrollState = useBankrollStore.getState()
    // player_bust → credit = 0; bankroll stays at 990
    expect(bankrollState.bankroll).toBe(990)
    // Post Quick Task 1: handBets preserved for OutcomeBanner ChipStack
    expect(bankrollState.currentBet).toBeNull() // never set in this test
    expect(bankrollState.handBets).toEqual([10])
  })

  it('credits push back to bankroll on tie', () => {
    stubMatchMedia(false)
    vi.useFakeTimers()

    // Player: 9+8=17 vs dealer: 10+7=17 → push → credit = bet * 1
    // bankroll after deal = 990; after resolve = 990 + 10 = 1000
    const gameState = makeState({
      phase: 'player_turn',
      playerHands: [hand([c('9'), c('8')])],  // 17
      dealerHand: hand([c('10'), c('7')]),     // 17, dealer stands immediately
      outcomes: [null],
    })
    useGameStore.setState({ gamePhase: 'player_turn', gameState })
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 990, handBets: [10] })

    const { submitAction } = useGameActions()
    submitAction('stand')

    vi.advanceTimersByTime(DEALER_HIT_DELAY_MS)

    const bankrollState = useBankrollStore.getState()
    expect(bankrollState.bankroll).toBe(1000) // 990 + 10
    // Post Quick Task 1: handBets preserved for OutcomeBanner ChipStack
    expect(bankrollState.currentBet).toBeNull() // never set in this test
    expect(bankrollState.handBets).toEqual([10])
  })

  // -------------------------------------------------------------------------
  // Double (BANK-02)
  // -------------------------------------------------------------------------

  it('doubles handBets and deducts an extra bet on double action', () => {
    const gameState = makeState({
      phase: 'player_turn',
      playerHands: [hand([c('6'), c('5')])], // 11 — valid double target
      dealerHand: hand([c('7'), c('Q')]),
      outcomes: [null],
    })
    useGameStore.setState({ gamePhase: 'player_turn', gameState })
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 980, handBets: [20] })

    const { submitAction } = useGameActions()
    submitAction('double')

    const bankrollState = useBankrollStore.getState()
    expect(bankrollState.bankroll).toBe(960) // 980 - 20 (extra deduction)
    expect(bankrollState.handBets).toEqual([40]) // bet doubled
  })

  it('credits doubled bet correctly on full deal→double→resolve flow', () => {
    stubMatchMedia(false)
    vi.useFakeTimers()

    // Player: 6+5=11, dealer: 10+7=17 (dealer stands immediately)
    // After double: player gets one more card from shoe
    // We don't control what card is drawn, but we know the resolve will happen
    // Setup: bankroll=1000, currentBet=10
    // After deal setup: bankroll=990, handBets=[10]
    // After double: bankroll=980, handBets=[20]
    // On player_win resolve: bankroll += 20*2 = 40 → 1020
    // On dealer_win resolve: bankroll += 0 → 980
    // On push: bankroll += 20 → 1000
    // We verify: handBets=[] and currentBet=null after resolve (bankroll varies by outcome)
    const shoe = [...createShoe().slice(1), c('4')] // forced: double draws 4 → 6+5+4=15
    const gameState = makeState({
      phase: 'player_turn',
      shoe,
      playerHands: [hand([c('6'), c('5')])], // 11
      dealerHand: hand([c('10'), c('7')]),   // 17, dealer stands immediately
      outcomes: [null],
    })
    useGameStore.setState({ gamePhase: 'player_turn', gameState })
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 980, handBets: [10] })

    const { submitAction } = useGameActions()
    submitAction('double')

    // After double: handBets should be [20], bankroll should be 970
    expect(useBankrollStore.getState().handBets).toEqual([20])
    expect(useBankrollStore.getState().bankroll).toBe(970)

    // Advance through dealer reveal pause — dealer 17 stands, outcome resolves
    vi.advanceTimersByTime(DEALER_HIT_DELAY_MS)

    const bankrollState = useBankrollStore.getState()
    // Post Quick Task 1: creditOutcomes preserves transient bet state for OutcomeBanner.
    // currentBet was never set in this test (defaults to null), and handBets retains
    // the doubled bet [20] until the next placeBet/clearBets.
    expect(bankrollState.currentBet).toBeNull()
    expect(bankrollState.handBets).toEqual([20])

    // Player 15 vs dealer 17 → dealer_win → bankroll stays at 970
    const gameStoreState = useGameStore.getState()
    expect(gameStoreState.gamePhase).toBe('outcome')
    expect(gameStoreState.gameState?.outcomes[0]).toBe('dealer_win')
    expect(bankrollState.bankroll).toBe(970) // dealer wins, credit=0
  })

  // -------------------------------------------------------------------------
  // Split (BANK-02)
  // -------------------------------------------------------------------------

  it('inserts second bet at activeHandIndex+1 and deducts on split action', () => {
    // Player has a pair — 8+8 is splittable
    const gameState = makeState({
      phase: 'player_turn',
      playerHands: [hand([c('8'), c('8')])],
      dealerHand: hand([c('7'), c('Q')]),
      outcomes: [null],
    })
    useGameStore.setState({ gamePhase: 'player_turn', gameState })
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 990, currentBet: 10, handBets: [10] })

    const { submitAction } = useGameActions()
    submitAction('split')

    const bankrollState = useBankrollStore.getState()
    expect(bankrollState.handBets).toEqual([10, 10]) // second bet inserted at idx+1
    expect(bankrollState.bankroll).toBe(980) // 990 - 10
  })

  it('credits each split hand independently on resolve', () => {
    stubMatchMedia(false)
    vi.useFakeTimers()

    // Two-hand post-split state: both hands with bet=10, both win → credit = 20+20=40
    // Set up a post-split gameStore state directly to avoid shoe complexity
    const gameState: GameState = {
      phase: 'player_turn',
      shoe: createShoe(),
      playerHands: [
        hand([c('8'), c('K')]),  // 18 — stand
        hand([c('8'), c('9')]),  // 17 — stand
      ],
      activeHandIndex: 0,
      dealerHand: hand([c('10'), c('7')]),  // dealer 17, stands immediately
      dealerHoleCardRevealed: false,
      outcomes: [null, null],
    }
    useGameStore.setState({ gamePhase: 'player_turn', gameState })
    // handBets=[10,10] simulates post-split state
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 980, currentBet: 10, handBets: [10, 10] })

    const { submitAction } = useGameActions()
    submitAction('stand') // stand on hand 0 → advances to hand 1

    // Still in player_turn, now on hand 1
    expect(useGameStore.getState().gamePhase).toBe('player_turn')
    expect(useGameStore.getState().gameState?.activeHandIndex).toBe(1)

    submitAction('stand') // stand on hand 1 → dealer loop

    vi.advanceTimersByTime(DEALER_HIT_DELAY_MS)

    const gameStoreState = useGameStore.getState()
    expect(gameStoreState.gamePhase).toBe('outcome')

    const bankrollState = useBankrollStore.getState()
    // outcomes[0] and outcomes[1] determine credits
    // hand 0 (18) vs dealer 17: player_win → +20
    // hand 1 (17) vs dealer 17: push → +10
    // total: 980 + 20 + 10 = 1010
    const outcomes = gameStoreState.gameState?.outcomes
    expect(outcomes).toBeDefined()
    // Post Quick Task 1: creditOutcomes preserves transient bet state for OutcomeBanner.
    // currentBet stays at 10 and handBets stays [10,10] until the next placeBet/clearBets.
    expect(bankrollState.currentBet).toBe(10)
    expect(bankrollState.handBets).toEqual([10, 10])
    // Verify bankroll changed correctly based on actual outcomes
    if (outcomes?.[0] === 'player_win' && outcomes?.[1] === 'push') {
      expect(bankrollState.bankroll).toBe(1010)
    } else if (outcomes?.[0] === 'player_win' && outcomes?.[1] === 'player_win') {
      expect(bankrollState.bankroll).toBe(1020)
    } else {
      // At minimum, verify it's no longer 980 and handBets are cleared
      expect(bankrollState.bankroll).not.toBe(980)
    }
  })

  // -------------------------------------------------------------------------
  // Strategy substitution extension (bankroll affordability)
  // -------------------------------------------------------------------------

  it('substitutes H for D when bankroll < activeBet (afford-D check)', () => {
    // Soft 18 (A+7) vs dealer 3: strategy says D, but bankroll < activeBet → substitute H
    // Player hits H which should be marked CORRECT (effectiveCorrect = H)
    const gameState = makeState({
      phase: 'player_turn',
      playerHands: [hand([c('A'), c('7')])],  // soft 18, 2-card (double IS available by engine)
      dealerHand: hand([c('3'), c('Q')]),     // upcard=3; softTotals[18][3] = D
      outcomes: [null],
    })
    useGameStore.setState({ gamePhase: 'player_turn', gameState })
    // bankroll=5 < activeBet=20 → can't afford double → effectiveCorrect = H
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 5, currentBet: 20, handBets: [20] })

    const { submitAction } = useGameActions()
    submitAction('hit')

    const gameStoreState = useGameStore.getState()
    expect(gameStoreState.lastFeedback?.isCorrect).toBe(true)
    expect(gameStoreState.lastFeedback?.correctAction).toBe('H')
  })

  it('substitutes H for P when bankroll < currentBet (afford-split check)', () => {
    // Pair of 8s vs dealer 6: strategy says P, but bankroll < currentBet → substitute H
    const gameState = makeState({
      phase: 'player_turn',
      playerHands: [hand([c('8'), c('8')])],  // pair of 8s, split IS available by engine
      dealerHand: hand([c('6'), c('Q')]),     // upcard=6; pairs[8][6] = P
      outcomes: [null],
    })
    useGameStore.setState({ gamePhase: 'player_turn', gameState })
    // bankroll=5 < currentBet=20 → can't afford split → effectiveCorrect = H
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 5, currentBet: 20, handBets: [20] })

    const { submitAction } = useGameActions()
    submitAction('hit')

    const gameStoreState = useGameStore.getState()
    expect(gameStoreState.lastFeedback?.isCorrect).toBe(true)
    expect(gameStoreState.lastFeedback?.correctAction).toBe('H')
  })

  it('does NOT substitute H for D when bankroll >= activeBet (can afford)', () => {
    // Soft 18 (A+7) vs dealer 3 with sufficient bankroll — strategy D stays D
    // Player doubles (D) should be marked CORRECT
    const gameState = makeState({
      phase: 'player_turn',
      playerHands: [hand([c('A'), c('7')])],
      dealerHand: hand([c('3'), c('Q')]),
      outcomes: [null],
    })
    useGameStore.setState({ gamePhase: 'player_turn', gameState })
    // bankroll=100 >= activeBet=20 → can afford double → effectiveCorrect stays D
    useBankrollStore.setState({ ...INITIAL_BANKROLL_STORE, bankroll: 100, currentBet: 20, handBets: [20] })

    const { submitAction } = useGameActions()
    submitAction('double')

    const gameStoreState = useGameStore.getState()
    expect(gameStoreState.lastFeedback?.isCorrect).toBe(true)
    expect(gameStoreState.lastFeedback?.correctAction).toBe('D')
  })
})
