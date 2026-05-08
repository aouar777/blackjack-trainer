import { useRef, useEffect } from 'react'
import { useGameStore } from '../../store/gameStore'
import { useBankrollStore } from '../../store/bankrollStore'
import { calculateTotal } from '../../engine/hand'
import type { Card as CardType } from '../../engine/card'
import { Card } from '../Card/Card'
import { cardId } from '../Card/cardId'
import { ChipStack } from '../ChipStack/ChipStack'

function formatTotal(cards: CardType[]): string {
  const { total, isSoft } = calculateTotal(cards)
  return isSoft ? `Soft ${total}` : `Hard ${total}`
}

export function PlayerArea() {
  const gameState = useGameStore((s) => s.gameState)
  const gamePhase = useGameStore((s) => s.gamePhase)
  // handBets is read here (above any conditional return) so hook count stays
  // stable across renders — Plan 04-04 lock.
  const handBets = useBankrollStore((s) => s.handBets)
  // Per-hand previous card references for isNew detection
  const prevHandCardsRef = useRef<CardType[][]>([])

  // READ-ONLY during render — safe under StrictMode (no mutation here)
  const prevHandCards = prevHandCardsRef.current

  // Update ref AFTER commit so StrictMode double-invocations both see the same prev value
  useEffect(() => {
    prevHandCardsRef.current = gameState ? gameState.playerHands.map((h) => h.cards) : []
  })

  if (!gameState) {
    return null
  }

  const { playerHands, activeHandIndex } = gameState
  const multipleHands = playerHands.length > 1
  const isPlayerTurn = gamePhase === 'player_turn'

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

        // Cards from previous render for this hand slot (by position, not identity)
        const prevCards = prevHandCards[i] ?? []

        // Build map: new card object → stagger index
        const newCardIndexes = new Map<CardType, number>()
        let staggerIdx = 0
        for (const card of hand.cards) {
          if (!prevCards.includes(card)) {
            newCardIndexes.set(card, staggerIdx++)
          }
        }

        return (
          <div key={i} className={containerClass}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">{title}</h3>
              <ChipStack amount={handBets[i] ?? 0} />
            </div>
            <div className="flex items-end [&>*+*]:-ml-6 sm:[&>*+*]:-ml-8 mb-2 min-h-[6rem]">
              {hand.cards.map((card) => {
                const isNew = newCardIndexes.has(card)
                const stagger = newCardIndexes.get(card) ?? 0
                return (
                  <Card
                    key={cardId(card)}
                    rank={card.rank}
                    suit={card.suit}
                    isNew={isNew}
                    animationDelayMs={isNew ? stagger * 150 : 0}
                  />
                )
              })}
            </div>
            <p className="text-sm text-gray-600 font-medium">{formatTotal(hand.cards)}</p>
          </div>
        )
      })}
    </div>
  )
}
