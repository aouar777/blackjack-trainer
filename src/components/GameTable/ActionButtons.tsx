import { useGameStore } from '../../store/gameStore'
import { useGameActions } from '../../hooks/useGameActions'
import { getAvailableActions } from '../../engine/gameState'
import { useBankrollStore } from '../../store/bankrollStore'
import type { PlayerAction } from '../../engine/gameState'

const baseBtn =
  'px-4 py-2 rounded-lg font-semibold text-white shadow-sm ' +
  'transition-all duration-150 ease-out ' +
  'hover:scale-105 hover:shadow-md ' +
  'active:scale-95 active:shadow-sm ' +
  'disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none disabled:shadow-none ' +
  'motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100'

export function ActionButtons() {
  const gameState = useGameStore((s) => s.gameState)
  const gamePhase = useGameStore((s) => s.gamePhase)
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

  // Bankroll affordability gating (React layer — engine stays pure)
  // Engine's getAvailableActions is NOT given bankroll. Affordability is a UI concern.
  // This implements the Bug C extended contract: double/split disabled when engine says
  // unavailable OR when bankroll is insufficient.
  const bankroll = useBankrollStore((s) => s.bankroll)
  const handBets = useBankrollStore((s) => s.handBets)
  const currentBet = useBankrollStore((s) => s.currentBet)
  const activeBet = handBets[gameState.activeHandIndex] ?? currentBet ?? 0

  const canAffordDouble = bankroll >= activeBet
  const canAffordSplit = bankroll >= (currentBet ?? 0)

  const canDouble = availableActions.includes('double') && canAffordDouble
  const canSplit = availableActions.includes('split') && canAffordSplit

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
        className={`${baseBtn} bg-red-500 hover:bg-red-600`}
      >
        Hit
      </button>
      <button
        onClick={() => handleAction('stand')}
        disabled={!isPlayerTurn}
        className={`${baseBtn} bg-green-600 hover:bg-green-700`}
      >
        Stand
      </button>
      <button
        onClick={() => handleAction('double')}
        disabled={!isPlayerTurn || !canDouble}
        aria-label={
          !canAffordDouble && availableActions.includes('double')
            ? 'Not enough bankroll to double'
            : undefined
        }
        className={`${baseBtn} bg-amber-500 hover:bg-amber-600`}
      >
        Double
      </button>
      <button
        onClick={() => handleAction('split')}
        disabled={!isPlayerTurn || !canSplit}
        aria-label={
          !canAffordSplit && availableActions.includes('split')
            ? 'Not enough bankroll to split'
            : undefined
        }
        className={`${baseBtn} bg-blue-600 hover:bg-blue-700`}
      >
        Split
      </button>
    </div>
  )
}
