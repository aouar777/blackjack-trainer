import { useUIStore } from '../../store/uiStore'
import { useDrillStore } from '../../store/drillStore'
import { useGameStore } from '../../store/gameStore'
import { cancelDealerTimer } from '../../hooks/useGameActions'
import { useBankrollStore } from '../../store/bankrollStore'

export function ModeToggle() {
  const { mode } = useUIStore()

  function handleSetMode(newMode: 'drill' | 'game') {
    cancelDealerTimer()
    useUIStore.getState().setMode(newMode)
    // Reset drill state to prevent stale hand carry-over
    useDrillStore.setState({
      drillPhase: 'dealing',
      gameState: null,
      lastFeedback: null,
    })
    // Reset game state symmetrically on every mode switch (research Pitfall #7)
    useGameStore.setState({
      gamePhase: 'idle',
      gameState: null,
      feedbackHistory: [],
      lastFeedback: null,
    })
    // Forfeit any in-flight bet — bet was already deducted from bankroll at deal;
    // no refund on mode switch (casino-realistic, prevents exit exploit).
    // Settings + bankroll persist; only currentBet/handBets are cleared.
    useBankrollStore.setState({ currentBet: null, handBets: [] })
  }

  return (
    <div className="inline-flex rounded-lg border border-gray-300 overflow-hidden">
      <button
        onClick={() => handleSetMode('drill')}
        className={`px-4 py-2 font-semibold text-sm ${
          mode === 'drill'
            ? 'bg-blue-600 text-white'
            : 'bg-white text-gray-700 hover:bg-gray-50'
        }`}
      >
        Drill
      </button>
      <button
        onClick={() => handleSetMode('game')}
        className={`px-4 py-2 font-semibold text-sm border-l border-gray-300 ${
          mode === 'game'
            ? 'bg-blue-600 text-white'
            : 'bg-white text-gray-700 hover:bg-gray-50'
        }`}
      >
        Full Game
      </button>
    </div>
  )
}
