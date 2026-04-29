import { useDrillStore } from '../../store/drillStore'
import { useDrillActions } from '../../hooks/useDrillActions'
import type { Action } from '../../engine/strategy'

const actionLabel: Record<Action, string> = {
  H: 'Hit',
  S: 'Stand',
  D: 'Double',
  P: 'Split',
}

export function FeedbackBanner() {
  const { lastFeedback, drillPhase } = useDrillStore()
  const { dealNext } = useDrillActions()

  if (drillPhase !== 'showing_feedback' || !lastFeedback) {
    return null
  }

  const { isCorrect, correctAction, explanation } = lastFeedback

  return (
    <div
      className={`rounded-xl p-4 text-lg banner-slide-in ${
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
      <button
        onClick={dealNext}
        className="mt-3 px-4 py-2 rounded font-semibold bg-gray-800 text-white hover:bg-gray-700"
      >
        Next Hand
      </button>
    </div>
  )
}
