import { useGameStore } from '../../store/gameStore'
import { useBankrollStore } from '../../store/bankrollStore'
import type { HandOutcome } from '../../engine/gameState'
import { Card } from '../Card/Card'
import { cardId } from '../Card/cardId'
import { ChipStack } from '../ChipStack/ChipStack'

// NOTE: The "Next Hand" button has been intentionally REMOVED.
// BetArea (rendered below OutcomeBanner by GameTable) owns the deal trigger now.
// After a hand resolves (outcome/natural), BetArea shows BetPicker so the user
// places a new bet before the next deal — per locked decision in 04-03.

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
  const gameState = useGameStore((s) => s.gameState)
  const gamePhase = useGameStore((s) => s.gamePhase)
  // handBets is read above the early returns so hook count stays stable
  // across renders — Plan 04-04 lock. creditOutcomes (post Quick Task 1)
  // leaves handBets populated through the outcome phase, so the ChipStack
  // shows what was bet on each resolved hand.
  const handBets = useBankrollStore((s) => s.handBets)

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
              <ChipStack amount={handBets[i] ?? 0} />
              <span className="font-bold text-lg ml-auto">{outcomeLabel[outcome]}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
