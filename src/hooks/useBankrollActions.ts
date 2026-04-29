import type { HandOutcome } from '../engine/gameState'
import { useBankrollStore } from '../store/bankrollStore'
import type { BankrollSettings } from '../store/bankrollStore'

export function useBankrollActions() {
  function placeBet(amount: number): void {
    const { bankroll, settings } = useBankrollStore.getState()
    const rounded = Math.round(amount)
    const clamped = Math.max(settings.minBet, Math.min(settings.maxBet, rounded))
    const safe = Math.min(clamped, bankroll)
    useBankrollStore.setState({ currentBet: safe })
  }

  function deductBetOnDeal(): void {
    const { bankroll, currentBet } = useBankrollStore.getState()
    if (currentBet == null) return
    useBankrollStore.setState({ bankroll: bankroll - currentBet, handBets: [currentBet] })
  }

  function deductSplitBet(activeHandIndex: number): void {
    const { bankroll, handBets, currentBet } = useBankrollStore.getState()
    if (currentBet == null) return
    // CRITICAL: insert at activeHandIndex+1, NOT append — mirrors engine playerSplit insertion
    const newHandBets = [
      ...handBets.slice(0, activeHandIndex + 1),
      currentBet,
      ...handBets.slice(activeHandIndex + 1),
    ]
    useBankrollStore.setState({ bankroll: bankroll - currentBet, handBets: newHandBets })
  }

  function deductDoubleBet(handIndex: number): void {
    const { bankroll, handBets } = useBankrollStore.getState()
    const originalBet = handBets[handIndex] ?? 0
    const newHandBets = handBets.map((b, i) => (i === handIndex ? b * 2 : b))
    useBankrollStore.setState({ bankroll: bankroll - originalBet, handBets: newHandBets })
  }

  function creditOutcomes(outcomes: (HandOutcome | null)[]): void {
    const { handBets } = useBankrollStore.getState()
    let credit = 0
    outcomes.forEach((outcome, i) => {
      const bet = handBets[i] ?? 0
      switch (outcome) {
        case 'player_blackjack':
          credit += Math.floor(bet * 2.5) // 3:2 payout, floor to avoid half-dollar drift
          break
        case 'player_win':
          credit += bet * 2
          break
        case 'push':
          credit += bet * 1
          break
        case 'dealer_blackjack':
        case 'dealer_win':
        case 'player_bust':
        case null:
          credit += 0
          break
      }
    })
    const { bankroll } = useBankrollStore.getState()
    useBankrollStore.setState({ bankroll: bankroll + credit, currentBet: null, handBets: [] })
  }

  function resetBankroll(): void {
    const { settings } = useBankrollStore.getState()
    useBankrollStore.setState({ bankroll: settings.startingBankroll, currentBet: null, handBets: [] })
  }

  function updateSettings(partial: Partial<BankrollSettings>): void {
    const { settings } = useBankrollStore.getState()
    useBankrollStore.setState({ settings: { ...settings, ...partial } })
  }

  return {
    placeBet,
    deductBetOnDeal,
    deductSplitBet,
    deductDoubleBet,
    creditOutcomes,
    resetBankroll,
    updateSettings,
  }
}
