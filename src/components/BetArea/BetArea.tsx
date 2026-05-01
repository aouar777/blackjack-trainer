import { useGameStore } from '../../store/gameStore'
import { useBankrollStore } from '../../store/bankrollStore'
import { BetPicker } from './BetPicker'
import { BustScreen } from './BustScreen'

// BetArea: wrapper rendered by GameTable when the user needs to place a bet.
// Visible when gamePhase is 'idle', 'outcome', or 'natural'.
// - If bankroll < settings.minBet → show BustScreen (user can't afford any bet)
// - Otherwise → show BetPicker
export function BetArea() {
  const gamePhase = useGameStore((s) => s.gamePhase)
  const bankroll = useBankrollStore((s) => s.bankroll)
  const minBet = useBankrollStore((s) => s.settings.minBet)

  if (gamePhase !== 'idle' && gamePhase !== 'outcome' && gamePhase !== 'natural') {
    return null
  }

  if (bankroll < minBet) {
    return <BustScreen />
  }

  return <BetPicker />
}
