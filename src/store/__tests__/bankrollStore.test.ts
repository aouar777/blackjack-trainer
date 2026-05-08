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

  it('hydrates saved settings and ignores any saved bankroll value (resets to startingBankroll)', async () => {
    // Legacy payload from before Quick Task 2 — keep the bankroll field in the seed
    // to prove the loader IGNORES it and resets to settings.startingBankroll.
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
    // bankroll equals saved settings.startingBankroll, NOT the saved bankroll: 750
    expect(state.bankroll).toBe(2000)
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
    // bankroll always equals merged settings.startingBankroll (Quick Task 2: bankroll never restored from storage)
    expect(state.bankroll).toBe(1000)
  })

  it('does NOT persist bankroll changes to localStorage', async () => {
    const { useBankrollStore } = await import('../bankrollStore')
    useBankrollStore.setState({ bankroll: 500 })
    const raw = storage.get(STORAGE_KEY)
    expect(raw).toBeDefined()
    const parsed = JSON.parse(raw!) as Record<string, unknown>
    expect('bankroll' in parsed).toBe(false)
  })

  it('resets bankroll to settings.startingBankroll on each load even when prior session left it depleted', async () => {
    // Simulate a prior session that wrote a low bankroll (legacy payload from before Quick Task 2).
    storage.set(
      STORAGE_KEY,
      JSON.stringify({
        bankroll: 0,
        lastBet: 50,
        settings: {
          startingBankroll: 1500,
          minBet: 1,
          maxBet: 500,
          chipDenominations: [1, 5, 25, 100, 500],
        },
      }),
    )
    const { useBankrollStore } = await import('../bankrollStore')
    const state = useBankrollStore.getState()
    expect(state.bankroll).toBe(1500) // reset to startingBankroll, ignoring saved bankroll: 0
    expect(state.lastBet).toBe(50) // lastBet still hydrated
    expect(state.settings.startingBankroll).toBe(1500)
  })

  it('does NOT persist bankroll, currentBet, or handBets', async () => {
    const { useBankrollStore } = await import('../bankrollStore')
    useBankrollStore.setState({ bankroll: 500, currentBet: 10, handBets: [10, 5] })
    const raw = storage.get(STORAGE_KEY)
    expect(raw).toBeDefined()
    const parsed = JSON.parse(raw!) as Record<string, unknown>
    expect('bankroll' in parsed).toBe(false)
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

  // -------------------------------------------------------------------------
  // lastBet persistence (Quick Task 1 — QUICK-PERSIST-LAST-BET)
  // -------------------------------------------------------------------------
  describe('lastBet persistence', () => {
    it('defaults lastBet to null when localStorage is empty', async () => {
      const { useBankrollStore } = await import('../bankrollStore')
      const state = useBankrollStore.getState()
      expect(state.lastBet).toBeNull()
    })

    it('hydrates lastBet from localStorage', async () => {
      storage.set(
        STORAGE_KEY,
        JSON.stringify({
          bankroll: 500,
          lastBet: 25,
          settings: {
            startingBankroll: 1000,
            minBet: 1,
            maxBet: 500,
            chipDenominations: [1, 5, 25, 100, 500],
          },
        }),
      )
      const { useBankrollStore } = await import('../bankrollStore')
      const state = useBankrollStore.getState()
      expect(state.lastBet).toBe(25)
    })

    it('persists lastBet changes to localStorage', async () => {
      const { useBankrollStore } = await import('../bankrollStore')
      useBankrollStore.setState({ lastBet: 50 })
      const raw = storage.get(STORAGE_KEY)
      expect(raw).toBeDefined()
      const parsed = JSON.parse(raw!) as { lastBet: number }
      expect(parsed.lastBet).toBe(50)
    })

    it('clears lastBet on null write', async () => {
      const { useBankrollStore } = await import('../bankrollStore')
      useBankrollStore.setState({ lastBet: 50 })
      useBankrollStore.setState({ lastBet: null })
      const raw = storage.get(STORAGE_KEY)
      expect(raw).toBeDefined()
      const parsed = JSON.parse(raw!) as { lastBet: number | null }
      expect(parsed.lastBet).toBeNull()
    })
  })
})

// ---------------------------------------------------------------------------
// clampBetToBankroll — pure helper exported from useBankrollActions
// (lives here because bankrollStore.test.ts already has the localStorage stub
// pattern set up via beforeEach; the helper itself reads no store state.)
// ---------------------------------------------------------------------------
describe('clampBetToBankroll', () => {
  const settings = {
    startingBankroll: 1000,
    minBet: 5,
    maxBet: 500,
    chipDenominations: [5, 25, 100, 500],
  }

  it('returns lastBet when it is affordable', async () => {
    const { clampBetToBankroll } = await import('../../hooks/useBankrollActions')
    expect(clampBetToBankroll(50, 1000, settings)).toBe(50)
  })

  it('returns largest affordable chip when lastBet exceeds bankroll', async () => {
    // lastBet=200, bankroll=80 → largest chip ≤ 80 AND ≤ maxBet AND ≥ minBet = 25
    const { clampBetToBankroll } = await import('../../hooks/useBankrollActions')
    expect(clampBetToBankroll(200, 80, settings)).toBe(25)
  })

  it('falls through to minBet when no chip denomination fits but minBet does NOT fit either', async () => {
    // lastBet=200, bankroll=10, denoms=[25,100,500], minBet=5 →
    // Path 1 fails (200>10), Path 2 finds no denom ≤ 10, falls to Path 3
    // Path 3: firstFit on [25,100,500] with bankroll=10 → undefined → minBet=5
    const tightSettings = { ...settings, chipDenominations: [25, 100, 500] }
    const { clampBetToBankroll } = await import('../../hooks/useBankrollActions')
    expect(clampBetToBankroll(200, 10, tightSettings)).toBe(5)
  })

  it('returns minBet when lastBet is null and no chip denomination fits', async () => {
    const tightSettings = { ...settings, chipDenominations: [25, 100, 500] }
    const { clampBetToBankroll } = await import('../../hooks/useBankrollActions')
    expect(clampBetToBankroll(null, 10, tightSettings)).toBe(5)
  })

  it('returns first affordable chip when lastBet is null (preserves prior default)', async () => {
    // First chip in [5,25,100,500] that fits at bankroll 1000 = 5
    const { clampBetToBankroll } = await import('../../hooks/useBankrollActions')
    expect(clampBetToBankroll(null, 1000, settings)).toBe(5)
  })

  it('returns largest affordable chip when lastBet sits below minBet (stale post-settings-bump)', async () => {
    // lastBet=2 (stale), minBet=5 → Path 1 fails (2<5), Path 2 picks largest chip = 500
    const { clampBetToBankroll } = await import('../../hooks/useBankrollActions')
    expect(clampBetToBankroll(2, 1000, settings)).toBe(500)
  })

  it('returns lastBet when bankroll exactly equals lastBet (boundary)', async () => {
    const { clampBetToBankroll } = await import('../../hooks/useBankrollActions')
    expect(clampBetToBankroll(50, 50, settings)).toBe(50)
  })

  it('returns lastBet when lastBet equals maxBet (boundary)', async () => {
    const { clampBetToBankroll } = await import('../../hooks/useBankrollActions')
    expect(clampBetToBankroll(500, 1000, settings)).toBe(500)
  })
})
