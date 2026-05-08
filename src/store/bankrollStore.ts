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
  bankroll: number
  lastBet: number | null
  settings: BankrollSettings
}> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Partial<{
      bankroll: number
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
    bankroll: saved.bankroll ?? settings.startingBankroll,
    currentBet: null,
    handBets: [],
    lastBet: saved.lastBet ?? null,
    settings,
  }
}

export const useBankrollStore = create<BankrollStore>()(() => buildInitialState())

// Subscribe and persist on every change (bankroll + lastBet + settings only;
// currentBet/handBets are transient).
// Guard is inside the callback so the subscription is always registered but only writes when window exists
useBankrollStore.subscribe((state) => {
  if (typeof window === 'undefined') return
  try {
    const toSave = {
      bankroll: state.bankroll,
      lastBet: state.lastBet,
      settings: state.settings,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
  } catch {
    // Quota exceeded or unavailable — silently swallow
  }
})
