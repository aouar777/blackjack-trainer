import { useRef, useEffect } from 'react'
import { useDrillStore } from '../../store/drillStore'
import { useDrillActions } from '../../hooks/useDrillActions'
import { calculateTotal } from '../../engine/hand'
import { getAvailableActions } from '../../engine/gameState'
import type { PlayerAction } from '../../engine/gameState'
import type { Card as CardType } from '../../engine/card'
import { Card } from '../Card/Card'
import { cardId } from '../Card/cardId'

function formatTotal(cards: Parameters<typeof calculateTotal>[0]): string {
  const { total, isSoft } = calculateTotal(cards)
  return isSoft ? `Soft ${total}` : `Hard ${total}`
}

const baseBtn =
  'px-4 py-2 rounded-lg font-semibold text-white shadow-sm ' +
  'transition-all duration-150 ease-out ' +
  'hover:scale-105 hover:shadow-md ' +
  'active:scale-95 active:shadow-sm ' +
  'disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none disabled:shadow-none ' +
  'motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100'

export function DrillTable() {
  const { gameState, drillPhase } = useDrillStore()
  const { submitAction } = useDrillActions()
  // Track previous player hand card references to detect newly-added cards
  const prevCardsRef = useRef<CardType[]>([])

  // READ-ONLY during render — safe under StrictMode (no mutation here)
  const prevCards = prevCardsRef.current

  // Update ref AFTER commit so StrictMode double-invocations both see the same prev value
  // Hooks must be called unconditionally, so this is placed before the early return
  const activeCards = gameState && drillPhase !== 'dealing'
    ? gameState.playerHands[gameState.activeHandIndex].cards
    : null
  useEffect(() => {
    prevCardsRef.current = activeCards ?? []
  })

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

  // Build map: new card object → stagger index
  const newCardIndexes = new Map<CardType, number>()
  let staggerIdx = 0
  for (const card of activeHand.cards) {
    if (!prevCards.includes(card)) {
      newCardIndexes.set(card, staggerIdx++)
    }
  }

  function handleAction(action: PlayerAction) {
    if (!buttonsDisabled) submitAction(action)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Dealer upcard */}
      <div className="rounded-xl bg-white p-4 ring-1 ring-gray-200 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3 tracking-wide">Dealer shows</h3>
        <div className="flex items-end min-h-[6rem]">
          <Card rank={dealerUpcard.rank} suit={dealerUpcard.suit} />
        </div>
      </div>

      {/* Player hand */}
      <div className="rounded-xl bg-white p-4 ring-1 ring-gray-200 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3 tracking-wide">Your hand</h3>
        <div className="flex items-end [&>*+*]:-ml-6 sm:[&>*+*]:-ml-8 mb-2 min-h-[6rem]">
          {activeHand.cards.map((card) => {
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
        <p className="text-sm text-gray-600 font-medium">{formatTotal(activeHand.cards)}</p>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => handleAction('hit')}
          disabled={buttonsDisabled}
          className={`${baseBtn} bg-red-500 hover:bg-red-600`}
        >
          Hit
        </button>
        <button
          onClick={() => handleAction('stand')}
          disabled={buttonsDisabled}
          className={`${baseBtn} bg-green-600 hover:bg-green-700`}
        >
          Stand
        </button>
        <button
          onClick={() => handleAction('double')}
          disabled={buttonsDisabled || !canDouble}
          className={`${baseBtn} bg-amber-500 hover:bg-amber-600`}
        >
          Double
        </button>
        <button
          onClick={() => handleAction('split')}
          disabled={buttonsDisabled || !canSplit}
          className={`${baseBtn} bg-blue-600 hover:bg-blue-700`}
        >
          Split
        </button>
      </div>
    </div>
  )
}
