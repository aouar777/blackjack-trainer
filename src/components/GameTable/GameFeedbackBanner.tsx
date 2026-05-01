import { useGameStore } from '../../store/gameStore'
import type { Action } from '../../engine/strategy'

const actionLabel: Record<Action, string> = {
  H: 'Hit',
  S: 'Stand',
  D: 'Double',
  P: 'Split',
}

export function GameFeedbackBanner() {
  const lastFeedback = useGameStore((s) => s.lastFeedback)
  const gamePhase = useGameStore((s) => s.gamePhase)

  // Show during active play phases; hide during idle and natural (no player decision)
  const showPhases = ['player_turn', 'dealer_reveal', 'dealer_play', 'outcome'] as const
  const isVisible = (showPhases as readonly string[]).includes(gamePhase)

  if (!isVisible || !lastFeedback) return null

  const { isCorrect, correctAction, explanation } = lastFeedback

  return (
    <div
      className={`rounded-lg p-4 text-lg ${
        isCorrect ? 'bg-green-100 border border-green-300' : 'bg-red-100 border border-red-300'
      }`}
    >
      {isCorrect ? (
        <p className="font-semibold text-green-800">Correct!</p>
      ) : (
        <p className="font-semibold text-red-800">
          Incorrect — Correct move: {actionLabel[correctAction]}
        </p>
      )}
      {explanation && (
        <p className="text-sm text-gray-700 mt-2 italic">{explanation}</p>
      )}
    </div>
  )
}
