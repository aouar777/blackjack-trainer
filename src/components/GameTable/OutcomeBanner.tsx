import { useGameStore } from '../../store/gameStore'
import { useGameActions } from '../../hooks/useGameActions'
import type { HandOutcome } from '../../engine/gameState'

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
          <div key={i} className={`rounded-lg p-4 ${colorClass}`}>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-semibold text-gray-700 text-sm uppercase">{label}</span>
              <div className="flex gap-2 flex-wrap">
                {hand.cards.map((card, j) => (
                  <span
                    key={j}
                    className="inline-block border border-gray-400 rounded px-2 py-1 bg-white font-mono text-sm"
                  >
                    {card.rank} {card.suit}
                  </span>
                ))}
              </div>
              <span className="font-bold text-lg ml-auto">{outcomeLabel[outcome]}</span>
            </div>
          </div>
        )
      })}

      <button
        onClick={dealNext}
        className="mt-1 px-4 py-2 rounded font-semibold bg-gray-800 text-white hover:bg-gray-700"
      >
        Next Hand
      </button>
    </div>
  )
}
