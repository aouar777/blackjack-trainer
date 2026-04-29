import { useGameStore } from '../../store/gameStore'
import { calculateTotal } from '../../engine/hand'
import type { Card } from '../../engine/card'

function formatTotal(cards: Card[]): string {
  const { total, isSoft } = calculateTotal(cards)
  return isSoft ? `Soft ${total}` : `Hard ${total}`
}

export function PlayerArea() {
  const { gameState, gamePhase } = useGameStore()

  if (!gameState) return null

  const { playerHands, activeHandIndex } = gameState
  const multipleHands = playerHands.length > 1
  const isPlayerTurn = gamePhase === 'player_turn'

  return (
    <div className="flex flex-col gap-3">
      {playerHands.map((hand, i) => {
        const isActive = isPlayerTurn && i === activeHandIndex
        const borderClass = isActive
          ? 'border-2 border-blue-500'
          : 'border border-gray-300'

        let title = multipleHands ? `Hand ${i + 1}` : 'Your hand'
        if (hand.splitAce) {
          title += ' (Split Ace)'
        }

        return (
          <div key={i} className={`${borderClass} rounded-lg p-4 bg-white`}>
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">{title}</h3>
            <div className="flex gap-2 flex-wrap mb-2">
              {hand.cards.map((card, j) => (
                <span
                  key={j}
                  className="inline-block border border-gray-400 rounded px-3 py-2 bg-gray-50 font-mono text-lg"
                >
                  {card.rank} {card.suit}
                </span>
              ))}
            </div>
            <p className="text-sm text-gray-600 font-medium">{formatTotal(hand.cards)}</p>
          </div>
        )
      })}
    </div>
  )
}
