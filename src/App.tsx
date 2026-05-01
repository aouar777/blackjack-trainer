import { useEffect, useState } from 'react'
import { useUIStore } from './store/uiStore'
import { useDrillStore } from './store/drillStore'
import { useGameStore } from './store/gameStore'
import { useDrillActions } from './hooks/useDrillActions'
import { DrillTable } from './components/DrillTable/DrillTable'
import { FeedbackBanner } from './components/FeedbackBanner/FeedbackBanner'
import { GameTable } from './components/GameTable/GameTable'
import { ModeToggle } from './components/ModeToggle/ModeToggle'
import { StrategyChart } from './components/StrategyChart/StrategyChart'
import { BankrollChip } from './components/BankrollChip/BankrollChip'
import { SettingsPanel } from './components/Settings/SettingsPanel'
import { getHighlightKey } from './hooks/useStrategyHighlight'
import type { HighlightKey } from './hooks/useStrategyHighlight'

function App() {
  const { mode } = useUIStore()
  const { handsPlayed, correctCount, drillPhase, gameState } = useDrillStore()
  const gameModeState = useGameStore((s) => s.gameState)
  const gameModeFeedback = useGameStore((s) => s.lastFeedback)
  const drillActions = useDrillActions()
  const [settingsOpen, setSettingsOpen] = useState(false)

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
  // Game mode: BetPicker handles the first deal (auto-deal removed from GameTable).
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
          <div className="flex items-center gap-3">
            {/* Drill mode: show accuracy stats. Game mode: show bankroll chip. */}
            {mode === 'drill' && (
              <span className="text-sm text-gray-600 font-medium">
                {correctCount}/{handsPlayed} correct ({pct}%)
              </span>
            )}
            {mode === 'game' && <BankrollChip />}
            {/* Gear icon: visible in BOTH modes — settings can be configured before switching */}
            <button
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-600 hover:text-gray-800"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
          </div>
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

      {/* Settings modal — mounted outside main layout to avoid stacking context issues */}
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}

export default App
