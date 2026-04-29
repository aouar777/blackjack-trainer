import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'

const STORAGE_KEY = 'blackjack-bankroll'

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

describe('bankrollStore', () => {
  beforeEach(() => {
    storage.clear()
    vi.stubGlobal('localStorage', localStorageMock)
    vi.stubGlobal('window', {})
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads default settings when localStorage is empty', async () => {
    const { useBankrollStore } = await import('../bankrollStore')
    const state = useBankrollStore.getState()
    expect(state.bankroll).toBe(1000)
    expect(state.settings).toEqual({
      startingBankroll: 1000,
      minBet: 1,
      maxBet: 500,
      chipDenominations: [1, 5, 25, 100, 500],
    })
    expect(state.currentBet).toBeNull()
    expect(state.handBets).toEqual([])
  })

  it('hydrates saved bankroll and settings from localStorage', async () => {
    storage.set(
      STORAGE_KEY,
      JSON.stringify({
        bankroll: 750,
        settings: {
          startingBankroll: 2000,
          minBet: 5,
          maxBet: 1000,
          chipDenominations: [5, 10, 50],
        },
      }),
    )
    const { useBankrollStore } = await import('../bankrollStore')
    const state = useBankrollStore.getState()
    expect(state.bankroll).toBe(750)
    expect(state.settings.startingBankroll).toBe(2000)
    expect(state.settings.minBet).toBe(5)
    expect(state.settings.maxBet).toBe(1000)
    expect(state.settings.chipDenominations).toEqual([5, 10, 50])
  })

  it('merges saved settings on top of defaults so missing fields get defaults', async () => {
    storage.set(STORAGE_KEY, JSON.stringify({ settings: { minBet: 10 } }))
    const { useBankrollStore } = await import('../bankrollStore')
    const state = useBankrollStore.getState()
    expect(state.settings.minBet).toBe(10)
    // Other fields default
    expect(state.settings.startingBankroll).toBe(1000)
    expect(state.settings.maxBet).toBe(500)
    expect(state.settings.chipDenominations).toEqual([1, 5, 25, 100, 500])
    // bankroll falls back to merged settings.startingBankroll
    expect(state.bankroll).toBe(1000)
  })

  it('persists bankroll changes to localStorage', async () => {
    const { useBankrollStore } = await import('../bankrollStore')
    useBankrollStore.setState({ bankroll: 500 })
    const raw = storage.get(STORAGE_KEY)
    expect(raw).toBeDefined()
    const parsed = JSON.parse(raw!) as { bankroll: number }
    expect(parsed.bankroll).toBe(500)
  })

  it('does NOT persist currentBet or handBets', async () => {
    const { useBankrollStore } = await import('../bankrollStore')
    useBankrollStore.setState({ currentBet: 10, handBets: [10, 5] })
    const raw = storage.get(STORAGE_KEY)
    expect(raw).toBeDefined()
    const parsed = JSON.parse(raw!) as Record<string, unknown>
    expect('currentBet' in parsed).toBe(false)
    expect('handBets' in parsed).toBe(false)
  })

  it('survives invalid JSON in localStorage and falls back to defaults', async () => {
    storage.set(STORAGE_KEY, 'not-json')
    const { useBankrollStore } = await import('../bankrollStore')
    const state = useBankrollStore.getState()
    expect(state.bankroll).toBe(1000)
    expect(state.settings).toEqual({
      startingBankroll: 1000,
      minBet: 1,
      maxBet: 500,
      chipDenominations: [1, 5, 25, 100, 500],
    })
  })
})
