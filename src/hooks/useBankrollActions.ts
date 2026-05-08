import type { HandOutcome } from '../engine/gameState'
import { useBankrollStore } from '../store/bankrollStore'
import type { BankrollSettings } from '../store/bankrollStore'

// ---------------------------------------------------------------------------
// clampBetToBankroll — pure helper, exported for direct unit testing.
//
// Returns the bet amount BetPicker should pre-select on mount.
// - If lastBet exists and is fully affordable (lastBet between minBet/maxBet
//   AND <= bankroll) → return lastBet
// - Else if lastBet exists but exceeds bankroll/maxBet (or sits below minBet)
//   → return the LARGEST chipDenomination that fits (≤ bankroll, ≤ maxBet,
//   ≥ minBet). If no chip fits, fall through to Path 3.
// - Else (no lastBet, or lastBet's Path 2 found nothing) → first chip
//   denomination that fits, else minBet (preserves prior default behavior).
//
// chipDenominations is assumed sorted ascending (enforced by SettingsPanel).
// ---------------------------------------------------------------------------
export function clampBetToBankroll(
  lastBet: number | null,
  bankroll: number,
  settings: BankrollSettings,
): number {
  const { minBet, maxBet, chipDenominations } = settings

  // Path 1: lastBet exists and is fully affordable → use it as-is
  if (lastBet != null && lastBet >= minBet && lastBet <= maxBet && lastBet <= bankroll) {
    return lastBet
  }

  // Path 2: lastBet exists but is unaffordable (over bankroll/maxBet, or under minBet)
  // → largest chip denomination that fits. Iterate descending (chipDenominations is ascending).
  // If no chip fits, fall through to Path 3.
  if (lastBet != null) {
    for (let i = chipDenominations.length - 1; i >= 0; i--) {
      const d = chipDenominations[i]
      if (d <= bankroll && d <= maxBet && d >= minBet) {
        return d
      }
    }
  }

  // Path 3: no lastBet (first ever, or post-reset) — preserve prior default.
  // First chip denom that fits, else minBet.
  const firstFit = chipDenominations.find((d) => d <= bankroll && d <= maxBet && d >= minBet)
  return firstFit ?? minBet
}

// ---------------------------------------------------------------------------
// useBankrollActions — public hook API for components and game flow.
// ---------------------------------------------------------------------------
export function useBankrollActions() {
  /**
   * Clears the prior hand's transient bet state. Called at the start of
   * each new bet (from placeBet) so that creditOutcomes can leave currentBet
   * and handBets in place during the outcome phase (so OutcomeBanner can
   * render ChipStack from handBets).
   */
  function clearBets(): void {
    useBankrollStore.setState({ currentBet: null, handBets: [] })
  }

  function placeBet(amount: number): void {
    // Clear the prior hand's transient bet state BEFORE seeding the new bet.
    // This is what allows creditOutcomes to leave currentBet/handBets intact
    // for the OutcomeBanner ChipStack.
    clearBets()

    const { bankroll, settings } = useBankrollStore.getState()
    const rounded = Math.round(amount)
    const clamped = Math.max(settings.minBet, Math.min(settings.maxBet, rounded))
    const safe = Math.min(clamped, bankroll)
    useBankrollStore.setState({ currentBet: safe, lastBet: safe })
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

  /**
   * Credits hand outcomes against handBets and adjusts bankroll.
   * Does NOT clear currentBet or handBets — those are cleared by the
   * NEXT placeBet via clearBets(). This lets OutcomeBanner render a
   * ChipStack on each resolved hand row using the still-present handBets.
   */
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
    useBankrollStore.setState({ bankroll: bankroll + credit })
  }

  function resetBankroll(): void {
    const { settings } = useBankrollStore.getState()
    useBankrollStore.setState({
      bankroll: settings.startingBankroll,
      currentBet: null,
      handBets: [],
      lastBet: null,
    })
  }

  function updateSettings(partial: Partial<BankrollSettings>): void {
    const { settings } = useBankrollStore.getState()
    useBankrollStore.setState({ settings: { ...settings, ...partial } })
  }

  return {
    placeBet,
    clearBets,
    deductBetOnDeal,
    deductSplitBet,
    deductDoubleBet,
    creditOutcomes,
    resetBankroll,
    updateSettings,
  }
}
