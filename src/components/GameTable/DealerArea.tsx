import { useRef } from 'react'
import { useGameStore } from '../../store/gameStore'
import { calculateTotal } from '../../engine/hand'
import type { Card as CardType } from '../../engine/card'
import { Card } from '../Card/Card'

function formatTotal(cards: CardType[]): string {
  const { total, isSoft } = calculateTotal(cards)
  return isSoft ? `Soft ${total}` : `Hard ${total}`
}

export function DealerArea() {
  const { gameState } = useGameStore()
  // Track previous card count to set isNew only on newly added cards
  const prevCountRef = useRef(0)

  if (!gameState) {
    prevCountRef.current = 0
    return null
  }

  const { dealerHand } = gameState
  const holeRevealed = gameState.dealerHoleCardRevealed
  const prevCount = prevCountRef.current
  prevCountRef.current = dealerHand.cards.length

  return (
    <div className="rounded-xl bg-white p-4 ring-1 ring-gray-200 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3 tracking-wide">Dealer</h3>
      <div className="flex items-end [&>*+*]:-ml-6 sm:[&>*+*]:-ml-8 mb-2 min-h-[6rem]">
        {dealerHand.cards.map((card, i) => {
          // Hole card = index 1; face-down until holeRevealed flips true
          // Index 0 is upcard (always face-up); index 1 is hole card
          const isHoleCard = i === 1
          const faceDown = isHoleCard && !holeRevealed
          return (
            <Card
              key={i}
              rank={card.rank}
              suit={card.suit}
              faceDown={faceDown}
              isNew={i >= prevCount}
              animationDelayMs={i >= prevCount ? Math.max(0, i - prevCount) * 150 : 0}
            />
          )
        })}
      </div>
      {holeRevealed && (
        <p className="text-sm text-gray-600 font-medium">{formatTotal(dealerHand.cards)}</p>
      )}
    </div>
  )
}
