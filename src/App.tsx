import { useEffect } from 'react'
import { useUIStore } from './store/uiStore'
import { useDrillStore } from './store/drillStore'
import { useGameStore } from './store/gameStore'
import { useDrillActions } from './hooks/useDrillActions'
import { DrillTable } from './components/DrillTable/DrillTable'
import { FeedbackBanner } from './components/FeedbackBanner/FeedbackBanner'
import { GameTable } from './components/GameTable/GameTable'
import { ModeToggle } from './components/ModeToggle/ModeToggle'
import { StrategyChart } from './components/StrategyChart/StrategyChart'
import { getHighlightKey } from './hooks/useStrategyHighlight'
import type { HighlightKey } from './hooks/useStrategyHighlight'

function App() {
  const { mode } = useUIStore()
  const { handsPlayed, correctCount, drillPhase, gameState } = useDrillStore()
  const { gameState: gameModeState, lastFeedback: gameModeFeedback } = useGameStore()
  const drillActions = useDrillActions()

  const highlightKey: HighlightKey | null = (() => {
    if (mode === 'drill') {
      return drillPhase === 'showing_feedback' && gameState
        ? getHighlightKey(
            gameState.playerHands[gameState.activeHandIndex].cards,
            gameState.dealerHand.cards[0]
          )
        : null
    }
    // mode === 'game' — highlight while feedback exists, regardless of phase
    // (chart stays visible during dealer_reveal / dealer_play / outcome per research Pattern 7)
    if (gameModeFeedback && gameModeState) {
      const fb = gameModeFeedback
      const hand = gameModeState.playerHands[fb.handIndex]
      if (!hand) return null
      return getHighlightKey(hand.cards, gameModeState.dealerHand.cards[0])
    }
    return null
  })()

  // On initial mount, deal the first drill hand
  useEffect(() => {
    drillActions.dealNext()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // When entering drill mode after a reset (mode switch), re-deal if the drill store is blank.
  // Read live store state (not closure) to avoid double-dealing on initial mount.
  // Game mode is handled by GameTable's own idle-guard useEffect on remount.
  useEffect(() => {
    if (mode === 'drill') {
      const { drillPhase: livePhase, gameState: liveGs } = useDrillStore.getState()
      if (livePhase === 'dealing' && !liveGs) {
        drillActions.dealNext()
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  const pct = handsPlayed === 0 ? '0' : Math.round((correctCount / handsPlayed) * 100).toString()

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto p-4 flex flex-col gap-4">
        {/* Header row */}
        <div className="flex items-center justify-between">
          <ModeToggle />
          {mode === 'drill' && (
            <span className="text-sm text-gray-600 font-medium">
              {correctCount}/{handsPlayed} correct ({pct}%)
            </span>
          )}
        </div>

        {/* Mode content */}
        {mode === 'drill' ? (
          <>
            <DrillTable />
            <FeedbackBanner />
            <div className="mt-6">
              <StrategyChart highlight={highlightKey} />
            </div>
          </>
        ) : (
          <>
            <GameTable />
            <div className="mt-6">
              <StrategyChart highlight={highlightKey} />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default App
