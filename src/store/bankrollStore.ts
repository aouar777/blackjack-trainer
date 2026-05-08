import { create } from 'zustand'

export interface BankrollSettings {
  startingBankroll: number
  minBet: number
  maxBet: number
  chipDenominations: number[]
}

export interface BankrollStore {
  bankroll: number
  currentBet: number | null
  handBets: number[]
  lastBet: number | null
  settings: BankrollSettings
}

const STORAGE_KEY = 'blackjack-bankroll'

const DEFAULT_SETTINGS: BankrollSettings = {
  startingBankroll: 1000,
  minBet: 1,
  maxBet: 500,
  chipDenominations: [1, 5, 25, 100, 500],
}

function loadFromStorage(): Partial<{
  lastBet: number | null
  settings: BankrollSettings
}> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Partial<{
      lastBet: number | null
      settings: BankrollSettings
    }>
  } catch {
    return {}
  }
}

function buildInitialState(): BankrollStore {
  const saved = loadFromStorage()
  const settings: BankrollSettings = { ...DEFAULT_SETTINGS, ...(saved.settings ?? {}) }
  return {
    // bankroll resets to startingBankroll on every page load — NOT persisted (Quick Task 2 retracted prior persist decision)
    bankroll: settings.startingBankroll,
    currentBet: null,
    handBets: [],
    lastBet: saved.lastBet ?? null,
    settings,
  }
}

export const useBankrollStore = create<BankrollStore>()(() => buildInitialState())

// Subscribe and persist on every change. Only `settings` and `lastBet` are persisted.
// `bankroll` resets to settings.startingBankroll on every page load — Quick Task 2 retracted
// the prior BANK-03 bankroll-persistence decision. `currentBet`/`handBets` are transient (unchanged).
useBankrollStore.subscribe((state) => {
  if (typeof window === 'undefined') return
  try {
    const toSave = {
      settings: state.settings,
      lastBet: state.lastBet,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
  } catch {
    // Quota exceeded or unavailable — silently swallow
  }
})
