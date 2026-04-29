import { useGameStore } from '../../store/gameStore'
import { useGameActions } from '../../hooks/useGameActions'
import { getAvailableActions } from '../../engine/gameState'
import type { PlayerAction } from '../../engine/gameState'

export function ActionButtons() {
  const { gameState, gamePhase } = useGameStore()
  const { submitAction } = useGameActions()

  // During idle, outcome, or natural: no buttons needed
  if (!gameState || gamePhase === 'idle' || gamePhase === 'outcome' || gamePhase === 'natural') {
    return null
  }

  // During dealer_reveal or dealer_play: render disabled buttons to preserve layout
  const isPlayerTurn = gamePhase === 'player_turn'
  const availableActions: PlayerAction[] = isPlayerTurn
    ? getAvailableActions(gameState)
    : []

  const canDouble = availableActions.includes('double')
  const canSplit = availableActions.includes('split')

  function handleAction(action: PlayerAction) {
    if (isPlayerTurn) {
      submitAction(action)
    }
  }

  return (
    <div className="flex gap-2 flex-wrap">
      <button
        onClick={() => handleAction('hit')}
        disabled={!isPlayerTurn}
        className="px-4 py-2 rounded font-semibold bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Hit
      </button>
      <button
        onClick={() => handleAction('stand')}
        disabled={!isPlayerTurn}
        className="px-4 py-2 rounded font-semibold bg-green-500 text-white hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Stand
      </button>
      <button
        onClick={() => handleAction('double')}
        disabled={!isPlayerTurn || !canDouble}
        className="px-4 py-2 rounded font-semibold bg-yellow-500 text-white hover:bg-yellow-600 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Double
      </button>
      <button
        onClick={() => handleAction('split')}
        disabled={!isPlayerTurn || !canSplit}
        className="px-4 py-2 rounded font-semibold bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Split
      </button>
    </div>
  )
}
