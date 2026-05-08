import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { useBankrollStore } from '../../store/bankrollStore'
import { useBankrollActions } from '../useBankrollActions'

const DEFAULT_SETTINGS = {
  startingBankroll: 1000,
  minBet: 1,
  maxBet: 500,
  chipDenominations: [1, 5, 25, 100, 500],
}

const storage = new Map<string, string>()
const localStorageMock = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => {
    storage.set(key, value)
  },
  removeItem: (key: string) => {
    storage.delete(key)
  },
  clear: () => storage.clear(),
}

describe('useBankrollActions', () => {
  beforeEach(() => {
    storage.clear()
    vi.stubGlobal('localStorage', localStorageMock)
    vi.stubGlobal('window', {})
    // Reset store to defaults without re-importing
    useBankrollStore.setState({
      bankroll: 1000,
      currentBet: null,
      handBets: [],
      settings: { ...DEFAULT_SETTINGS },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  // ---------------------------------------------------------------------------
  // placeBet
  // ---------------------------------------------------------------------------
  describe('placeBet', () => {
    it('rounds bet to whole dollars', () => {
      const { placeBet } = useBankrollActions()
      placeBet(5.7)
      expect(useBankrollStore.getState().currentBet).toBe(6)
    })

    it('clamps to minBet', () => {
      const { placeBet } = useBankrollActions()
      placeBet(0)
      expect(useBankrollStore.getState().currentBet).toBe(DEFAULT_SETTINGS.minBet)
    })

    it('clamps to maxBet', () => {
      const { placeBet } = useBankrollActions()
      placeBet(99999)
      expect(useBankrollStore.getState().currentBet).toBe(DEFAULT_SETTINGS.maxBet)
    })

    it('clamps to bankroll when amount > bankroll', () => {
      useBankrollStore.setState({ bankroll: 50 })
      const { placeBet } = useBankrollActions()
      placeBet(200)
      expect(useBankrollStore.getState().currentBet).toBe(50)
    })
  })

  // ---------------------------------------------------------------------------
  // deductBetOnDeal
  // ---------------------------------------------------------------------------
  describe('deductBetOnDeal', () => {
    it('subtracts currentBet from bankroll and seeds handBets', () => {
      useBankrollStore.setState({ bankroll: 1000, currentBet: 10 })
      const { deductBetOnDeal } = useBankrollActions()
      deductBetOnDeal()
      const state = useBankrollStore.getState()
      expect(state.bankroll).toBe(990)
      expect(state.handBets).toEqual([10])
    })

    it('is a no-op when currentBet is null', () => {
      useBankrollStore.setState({ bankroll: 1000, currentBet: null })
      const { deductBetOnDeal } = useBankrollActions()
      deductBetOnDeal()
      const state = useBankrollStore.getState()
      expect(state.bankroll).toBe(1000)
      expect(state.handBets).toEqual([])
    })
  })

  // ---------------------------------------------------------------------------
  // deductSplitBet
  // ---------------------------------------------------------------------------
  describe('deductSplitBet', () => {
    it('inserts second bet at activeHandIndex+1 and deducts from bankroll', () => {
      useBankrollStore.setState({ bankroll: 1000, currentBet: 10, handBets: [10] })
      const { deductSplitBet } = useBankrollActions()
      deductSplitBet(0)
      const state = useBankrollStore.getState()
      expect(state.handBets).toEqual([10, 10])
      expect(state.bankroll).toBe(990)
    })

    it('inserts at activeHandIndex+1 in multi-split scenario (distinguishable values)', () => {
      // handBets=[10, 20, 30], currentBet=15, split at index 1
      // expected: [10, 20, 15, 30] — new bet inserted after index 1
      useBankrollStore.setState({ bankroll: 1000, currentBet: 15, handBets: [10, 20, 30] })
      const { deductSplitBet } = useBankrollActions()
      deductSplitBet(1)
      const state = useBankrollStore.getState()
      expect(state.handBets).toEqual([10, 20, 15, 30])
      expect(state.bankroll).toBe(985)
    })
  })

  // ---------------------------------------------------------------------------
  // deductDoubleBet
  // ---------------------------------------------------------------------------
  describe('deductDoubleBet', () => {
    it('doubles handBets[handIndex] and deducts the original bet again from bankroll', () => {
      useBankrollStore.setState({ bankroll: 1000, handBets: [10] })
      const { deductDoubleBet } = useBankrollActions()
      deductDoubleBet(0)
      const state = useBankrollStore.getState()
      expect(state.handBets).toEqual([20])
      expect(state.bankroll).toBe(990)
    })

    it('only doubles the targeted hand in a split scenario', () => {
      useBankrollStore.setState({ bankroll: 1000, handBets: [10, 10] })
      const { deductDoubleBet } = useBankrollActions()
      deductDoubleBet(0)
      const state = useBankrollStore.getState()
      expect(state.handBets).toEqual([20, 10])
    })
  })

  // ---------------------------------------------------------------------------
  // creditOutcomes — covers all six HandOutcome values (BANK-02)
  // ---------------------------------------------------------------------------
  describe('creditOutcomes', () => {
    it('credits Math.floor(2.5x) bet on player_blackjack for even bets', () => {
      useBankrollStore.setState({ bankroll: 990, handBets: [10] })
      const { creditOutcomes } = useBankrollActions()
      creditOutcomes(['player_blackjack'])
      // Math.floor(10 * 2.5) = 25
      expect(useBankrollStore.getState().bankroll).toBe(1015)
    })

    it('credits Math.floor(2.5x) on player_blackjack for odd bets (floor not round)', () => {
      useBankrollStore.setState({ bankroll: 995, handBets: [5] })
      const { creditOutcomes } = useBankrollActions()
      creditOutcomes(['player_blackjack'])
      // Math.floor(5 * 2.5) = Math.floor(12.5) = 12
      expect(useBankrollStore.getState().bankroll).toBe(1007)
    })

    it('credits 2x bet on player_win', () => {
      useBankrollStore.setState({ bankroll: 990, handBets: [10] })
      const { creditOutcomes } = useBankrollActions()
      creditOutcomes(['player_win'])
      expect(useBankrollStore.getState().bankroll).toBe(1010)
    })

    it('credits 1x bet on push', () => {
      useBankrollStore.setState({ bankroll: 990, handBets: [10] })
      const { creditOutcomes } = useBankrollActions()
      creditOutcomes(['push'])
      expect(useBankrollStore.getState().bankroll).toBe(1000)
    })

    it('credits 0 on dealer_blackjack', () => {
      useBankrollStore.setState({ bankroll: 990, handBets: [10] })
      const { creditOutcomes } = useBankrollActions()
      creditOutcomes(['dealer_blackjack'])
      expect(useBankrollStore.getState().bankroll).toBe(990)
    })

    it('credits 0 on dealer_win', () => {
      useBankrollStore.setState({ bankroll: 990, handBets: [10] })
      const { creditOutcomes } = useBankrollActions()
      creditOutcomes(['dealer_win'])
      expect(useBankrollStore.getState().bankroll).toBe(990)
    })

    it('credits 0 on player_bust', () => {
      useBankrollStore.setState({ bankroll: 990, handBets: [10] })
      const { creditOutcomes } = useBankrollActions()
      creditOutcomes(['player_bust'])
      expect(useBankrollStore.getState().bankroll).toBe(990)
    })

    it('credits 0 on null outcome', () => {
      useBankrollStore.setState({ bankroll: 990, handBets: [10] })
      const { creditOutcomes } = useBankrollActions()
      creditOutcomes([null])
      expect(useBankrollStore.getState().bankroll).toBe(990)
    })

    it('credits per-hand for split outcomes', () => {
      // handBets=[10,20], outcomes=['player_win','push']
      // credit = 10*2 + 20*1 = 20 + 20 = 40
      useBankrollStore.setState({ bankroll: 970, handBets: [10, 20] })
      const { creditOutcomes } = useBankrollActions()
      creditOutcomes(['player_win', 'push'])
      expect(useBankrollStore.getState().bankroll).toBe(1010)
    })

    it('preserves currentBet and handBets after crediting (cleared by next placeBet/clearBets)', () => {
      // Per Quick Task 1: creditOutcomes leaves transient bet state intact so
      // OutcomeBanner can render a ChipStack on each resolved hand row.
      useBankrollStore.setState({ bankroll: 990, currentBet: 10, handBets: [10] })
      const { creditOutcomes } = useBankrollActions()
      creditOutcomes(['player_win'])
      const state = useBankrollStore.getState()
      expect(state.currentBet).toBe(10)
      expect(state.handBets).toEqual([10])
    })

    it('clearBets() clears currentBet and handBets without touching bankroll/lastBet', () => {
      useBankrollStore.setState({ bankroll: 1010, currentBet: 10, handBets: [10], lastBet: 10 })
      const { clearBets } = useBankrollActions()
      clearBets()
      const state = useBankrollStore.getState()
      expect(state.currentBet).toBeNull()
      expect(state.handBets).toEqual([])
      // bankroll and lastBet untouched
      expect(state.bankroll).toBe(1010)
      expect(state.lastBet).toBe(10)
    })

    it('placeBet (called for next hand) clears prior currentBet and handBets', () => {
      // Simulate end-of-hand state: handBets still set after creditOutcomes,
      // then user picks a new bet → placeBet clears prior transient state.
      useBankrollStore.setState({ bankroll: 1010, currentBet: 10, handBets: [10], lastBet: 10 })
      const { placeBet } = useBankrollActions()
      placeBet(25)
      const state = useBankrollStore.getState()
      expect(state.currentBet).toBe(25)
      expect(state.handBets).toEqual([])
      expect(state.lastBet).toBe(25)
    })
  })

  // ---------------------------------------------------------------------------
  // resetBankroll (BANK-04)
  // ---------------------------------------------------------------------------
  describe('resetBankroll', () => {
    it('restores bankroll to settings.startingBankroll', () => {
      useBankrollStore.setState({
        bankroll: 0,
        settings: { ...DEFAULT_SETTINGS, startingBankroll: 2000 },
      })
      const { resetBankroll } = useBankrollActions()
      resetBankroll()
      expect(useBankrollStore.getState().bankroll).toBe(2000)
    })

    it('preserves settings (does not touch them)', () => {
      const customSettings = {
        startingBankroll: 2000,
        minBet: 5,
        maxBet: 1000,
        chipDenominations: [5, 25, 100],
      }
      useBankrollStore.setState({ bankroll: 100, settings: customSettings })
      const { resetBankroll } = useBankrollActions()
      resetBankroll()
      expect(useBankrollStore.getState().settings).toEqual(customSettings)
    })

    it('clears currentBet and handBets', () => {
      useBankrollStore.setState({ bankroll: 500, currentBet: 25, handBets: [25, 25] })
      const { resetBankroll } = useBankrollActions()
      resetBankroll()
      const state = useBankrollStore.getState()
      expect(state.currentBet).toBeNull()
      expect(state.handBets).toEqual([])
    })
  })

  // ---------------------------------------------------------------------------
  // updateSettings (BANK-01)
  // ---------------------------------------------------------------------------
  describe('updateSettings', () => {
    it('merges partial settings into existing settings', () => {
      const { updateSettings } = useBankrollActions()
      updateSettings({ minBet: 5 })
      const state = useBankrollStore.getState()
      expect(state.settings.minBet).toBe(5)
      // Other fields preserved
      expect(state.settings.startingBankroll).toBe(DEFAULT_SETTINGS.startingBankroll)
      expect(state.settings.maxBet).toBe(DEFAULT_SETTINGS.maxBet)
      expect(state.settings.chipDenominations).toEqual(DEFAULT_SETTINGS.chipDenominations)
    })

    it('persists updated settings to localStorage', () => {
      const { updateSettings } = useBankrollActions()
      updateSettings({ startingBankroll: 5000 })
      const raw = storage.get('blackjack-bankroll')
      expect(raw).toBeDefined()
      const parsed = JSON.parse(raw!) as { settings: { startingBankroll: number } }
      expect(parsed.settings.startingBankroll).toBe(5000)
    })
  })
})
