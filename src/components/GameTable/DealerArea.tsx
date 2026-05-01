import { useRef, useEffect } from 'react'
import { useGameStore } from '../../store/gameStore'
import { calculateTotal } from '../../engine/hand'
import type { Card as CardType } from '../../engine/card'
import { Card } from '../Card/Card'
import { cardId } from '../Card/cardId'

function formatTotal(cards: CardType[]): string {
  const { total, isSoft } = calculateTotal(cards)
  return isSoft ? `Soft ${total}` : `Hard ${total}`
}

export function DealerArea() {
  const gameState = useGameStore((s) => s.gameState)
  // Track previous card references to detect newly-added cards
  const prevCardsRef = useRef<CardType[]>([])

  // READ-ONLY during render — safe under StrictMode (no mutation here)
  const prevCards = prevCardsRef.current

  // Update ref AFTER commit so StrictMode double-invocations both see the same prev value
  useEffect(() => {
    prevCardsRef.current = gameState ? gameState.dealerHand.cards : []
  })

  if (!gameState) {
    return null
  }

  const { dealerHand } = gameState
  const holeRevealed = gameState.dealerHoleCardRevealed

  // Build a map from new card object → stagger index (cards not seen in prev render)
  const newCardIndexes = new Map<CardType, number>()
  let staggerIdx = 0
  for (const c of dealerHand.cards) {
    if (!prevCards.includes(c)) {
      newCardIndexes.set(c, staggerIdx++)
    }
  }

  return (
    <div className="rounded-xl bg-white p-4 ring-1 ring-gray-200 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3 tracking-wide">Dealer</h3>
      <div className="flex items-end [&>*+*]:-ml-6 sm:[&>*+*]:-ml-8 mb-2 min-h-[6rem]">
        {dealerHand.cards.map((card, i) => {
          // Index 0 is upcard (always face-up); index 1 is hole card
          const isHoleCard = i === 1
          const faceDown = isHoleCard && !holeRevealed
          const isNew = newCardIndexes.has(card)
          const stagger = newCardIndexes.get(card) ?? 0
          return (
            <Card
              key={cardId(card)}
              rank={card.rank}
              suit={card.suit}
              faceDown={faceDown}
              isNew={isNew}
              animationDelayMs={isNew ? stagger * 150 : 0}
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
