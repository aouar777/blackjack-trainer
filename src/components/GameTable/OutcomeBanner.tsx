import { useGameStore } from '../../store/gameStore'
import { useGameActions } from '../../hooks/useGameActions'
import type { HandOutcome } from '../../engine/gameState'
import { Card } from '../Card/Card'
import { cardId } from '../Card/cardId'

const outcomeLabel: Record<HandOutcome, string> = {
  player_blackjack: 'Blackjack!',
  dealer_blackjack: 'Dealer Blackjack',
  push: 'Push',
  player_win: 'Win',
  dealer_win: 'Dealer Wins',
  player_bust: 'Bust',
}

function outcomeColorClass(outcome: HandOutcome): string {
  switch (outcome) {
    case 'player_blackjack':
    case 'player_win':
      return 'bg-green-100 border border-green-300'
    case 'push':
      return 'bg-yellow-100 border border-yellow-300'
    case 'dealer_blackjack':
    case 'dealer_win':
    case 'player_bust':
      return 'bg-red-100 border border-red-300'
  }
}

function outcomeRingClass(outcome: HandOutcome): string {
  switch (outcome) {
    case 'player_blackjack':
    case 'player_win':
      return 'ring-2 ring-green-500/60'
    case 'push':
      return 'ring-2 ring-amber-500/60'
    case 'dealer_blackjack':
    case 'dealer_win':
    case 'player_bust':
      return 'ring-2 ring-red-500/60'
  }
}

export function OutcomeBanner() {
  const { gameState, gamePhase } = useGameStore()
  const { dealNext } = useGameActions()

  if (gamePhase !== 'outcome' && gamePhase !== 'natural') return null
  if (!gameState) return null

  const { playerHands, outcomes } = gameState
  const multipleHands = playerHands.length > 1

  return (
    <div className="flex flex-col gap-3">
      {playerHands.map((hand, i) => {
        const outcome = outcomes[i]
        if (!outcome) return null

        const label = multipleHands ? `Hand ${i + 1}` : 'Result'
        const colorClass = outcomeColorClass(outcome)

        return (
          <div
            key={i}
            className={`rounded-xl p-4 ${colorClass} banner-slide-in`}
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-semibold text-gray-700 text-sm uppercase tracking-wide">{label}</span>
              <div className="flex items-end [&>*+*]:-ml-4">
                {hand.cards.map((card) => (
                  <Card
                    key={cardId(card)}
                    rank={card.rank}
                    suit={card.suit}
                    size="sm"
                    className={`${outcomeRingClass(outcome)} rounded-xl`}
                  />
                ))}
              </div>
              <span className="font-bold text-lg ml-auto">{outcomeLabel[outcome]}</span>
            </div>
          </div>
        )
      })}

      <button
        onClick={dealNext}
        className={
          'mt-2 px-4 py-2 rounded-lg font-semibold bg-gray-800 text-white shadow-sm ' +
          'transition-all duration-150 ease-out ' +
          'hover:scale-105 hover:bg-gray-700 hover:shadow-md ' +
          'active:scale-95 active:shadow-sm ' +
          'motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100'
        }
      >
        Next Hand
      </button>
    </div>
  )
}
