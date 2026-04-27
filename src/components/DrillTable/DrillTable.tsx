import { useDrillStore } from '../../store/drillStore'
import { useDrillActions } from '../../hooks/useDrillActions'
import { calculateTotal } from '../../engine/hand'
import { getAvailableActions } from '../../engine/gameState'
import type { PlayerAction } from '../../engine/gameState'

function formatTotal(cards: Parameters<typeof calculateTotal>[0]): string {
  const { total, isSoft } = calculateTotal(cards)
  return isSoft ? `Soft ${total}` : `Hard ${total}`
}

export function DrillTable() {
  const { gameState, drillPhase } = useDrillStore()
  const { submitAction } = useDrillActions()

  if (!gameState || drillPhase === 'dealing') {
    return (
      <div className="flex items-center justify-center p-8 text-gray-500">
        Dealing...
      </div>
    )
  }

  const activeHand = gameState.playerHands[gameState.activeHandIndex]
  const dealerUpcard = gameState.dealerHand.cards[0]
  const availableActions = getAvailableActions(gameState)
  const buttonsDisabled = drillPhase !== 'awaiting_action'

  const canDouble = availableActions.includes('double')
  const canSplit = availableActions.includes('split')

  function handleAction(action: PlayerAction) {
    if (!buttonsDisabled) {
      submitAction(action)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Dealer upcard */}
      <div className="border border-gray-300 rounded-lg p-4 bg-white">
        <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Dealer shows</h3>
        <div className="flex gap-2">
          <span className="inline-block border border-gray-400 rounded px-3 py-2 bg-gray-50 font-mono text-lg">
            {dealerUpcard.rank} {dealerUpcard.suit}
          </span>
        </div>
      </div>

      {/* Player hand */}
      <div className="border border-gray-300 rounded-lg p-4 bg-white">
        <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Your hand</h3>
        <div className="flex gap-2 flex-wrap mb-2">
          {activeHand.cards.map((card, i) => (
            <span
              key={i}
              className="inline-block border border-gray-400 rounded px-3 py-2 bg-gray-50 font-mono text-lg"
            >
              {card.rank} {card.suit}
            </span>
          ))}
        </div>
        <p className="text-sm text-gray-600 font-medium">{formatTotal(activeHand.cards)}</p>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => handleAction('hit')}
          disabled={buttonsDisabled}
          className="px-4 py-2 rounded font-semibold bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Hit
        </button>
        <button
          onClick={() => handleAction('stand')}
          disabled={buttonsDisabled}
          className="px-4 py-2 rounded font-semibold bg-green-500 text-white hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Stand
        </button>
        <button
          onClick={() => handleAction('double')}
          disabled={buttonsDisabled || !canDouble}
          className="px-4 py-2 rounded font-semibold bg-yellow-500 text-white hover:bg-yellow-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Double
        </button>
        <button
          onClick={() => handleAction('split')}
          disabled={buttonsDisabled || !canSplit}
          className="px-4 py-2 rounded font-semibold bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Split
        </button>
      </div>
    </div>
  )
}
