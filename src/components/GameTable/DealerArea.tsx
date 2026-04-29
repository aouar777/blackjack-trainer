import { useGameStore } from '../../store/gameStore'
import { calculateTotal } from '../../engine/hand'
import type { Card } from '../../engine/card'

function formatTotal(cards: Card[]): string {
  const { total, isSoft } = calculateTotal(cards)
  return isSoft ? `Soft ${total}` : `Hard ${total}`
}

export function DealerArea() {
  const { gameState } = useGameStore()

  if (!gameState) return null

  const { dealerHand } = gameState
  const holeRevealed = gameState.dealerHoleCardRevealed

  return (
    <div className="border border-gray-300 rounded-lg p-4 bg-white">
      <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Dealer</h3>
      <div className="flex gap-2 flex-wrap mb-2">
        {dealerHand.cards.map((card, i) => {
          // Index 0: upcard — always face-up
          if (i === 0) {
            return (
              <span
                key={i}
                className="inline-block border border-gray-400 rounded px-3 py-2 bg-gray-50 font-mono text-lg"
              >
                {card.rank} {card.suit}
              </span>
            )
          }
          // Index 1+: hole card and drawn cards — face-down until holeRevealed
          if (!holeRevealed) {
            return (
              <span
                key={i}
                className="inline-block border border-gray-400 rounded px-3 py-2 bg-gray-300 text-gray-600 font-mono text-lg"
              >
                ?
              </span>
            )
          }
          return (
            <span
              key={i}
              className="inline-block border border-gray-400 rounded px-3 py-2 bg-gray-50 font-mono text-lg"
            >
              {card.rank} {card.suit}
            </span>
          )
        })}
      </div>
      {holeRevealed && (
        <p className="text-sm text-gray-600 font-medium">{formatTotal(dealerHand.cards)}</p>
      )}
    </div>
  )
}
