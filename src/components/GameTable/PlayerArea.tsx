import { useRef } from 'react'
import { useGameStore } from '../../store/gameStore'
import { calculateTotal } from '../../engine/hand'
import type { Card as CardType } from '../../engine/card'
import { Card } from '../Card/Card'

function formatTotal(cards: CardType[]): string {
  const { total, isSoft } = calculateTotal(cards)
  return isSoft ? `Soft ${total}` : `Hard ${total}`
}

export function PlayerArea() {
  const { gameState, gamePhase } = useGameStore()
  // Per-hand previous card count for isNew tracking
  const prevCountsRef = useRef<number[]>([])

  if (!gameState) {
    prevCountsRef.current = []
    return null
  }

  const { playerHands, activeHandIndex } = gameState
  const multipleHands = playerHands.length > 1
  const isPlayerTurn = gamePhase === 'player_turn'
  const prevCounts = prevCountsRef.current
  prevCountsRef.current = playerHands.map((h) => h.cards.length)

  return (
    <div className="flex flex-col gap-3">
      {playerHands.map((hand, i) => {
        const isActive = isPlayerTurn && i === activeHandIndex
        const dimInactive = multipleHands && !isActive

        const containerClass = [
          'rounded-xl bg-white p-4 transition-all duration-300',
          'shadow-sm',
          isActive
            ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-gray-50 scale-[1.03] z-10 motion-reduce:scale-100 motion-reduce:ring-1'
            : 'ring-1 ring-gray-200',
          dimInactive ? 'opacity-70' : '',
        ].filter(Boolean).join(' ')

        let title = multipleHands ? `Hand ${i + 1}` : 'Your hand'
        if (hand.splitAce) title += ' (Split Ace)'

        const prevForHand = prevCounts[i] ?? 0

        return (
          <div key={i} className={containerClass}>
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3 tracking-wide">{title}</h3>
            <div className="flex items-end [&>*+*]:-ml-6 sm:[&>*+*]:-ml-8 mb-2 min-h-[6rem]">
              {hand.cards.map((card, j) => (
                <Card
                  key={`${i}-${j}`}
                  rank={card.rank}
                  suit={card.suit}
                  isNew={j >= prevForHand}
                  animationDelayMs={Math.max(0, j - prevForHand) * 150}
                />
              ))}
            </div>
            <p className="text-sm text-gray-600 font-medium">{formatTotal(hand.cards)}</p>
          </div>
        )
      })}
    </div>
  )
}
