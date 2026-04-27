import { createInitialState, dealHand, afterDeal } from '../engine/gameState'
import type { PlayerAction } from '../engine/gameState'
import { getCorrectAction } from '../engine/strategy'
import type { Action } from '../engine/strategy'
import { useDrillStore } from '../store/drillStore'
import { getExplanation } from '../data/explanations'

function playerActionToStrategyAction(action: PlayerAction): Action {
  switch (action) {
    case 'hit': return 'H'
    case 'stand': return 'S'
    case 'double': return 'D'
    case 'split': return 'P'
  }
}

export function useDrillActions() {
  function dealNext() {
    const currentState = useDrillStore.getState()
    let state = currentState.gameState ?? createInitialState()

    let dealt = afterDeal(dealHand(state))

    // Skip naturals — loop until we get a hand with a player decision
    let attempts = 0
    while (dealt.phase === 'resolving' && attempts < 100) {
      dealt = afterDeal(dealHand(dealt))
      attempts++
    }

    useDrillStore.setState({
      drillPhase: 'awaiting_action',
      gameState: dealt,
      lastFeedback: null,
    })
  }

  function submitAction(playerAction: PlayerAction) {
    const { drillPhase, gameState } = useDrillStore.getState()

    if (drillPhase !== 'awaiting_action' || !gameState) return

    const activeHand = gameState.playerHands[gameState.activeHandIndex]
    const dealerUpcard = gameState.dealerHand.cards[0]

    const correctAction = getCorrectAction(activeHand.cards, dealerUpcard)
    const playerStrategyAction = playerActionToStrategyAction(playerAction)
    const isCorrect = playerStrategyAction === correctAction
    const explanation = getExplanation(activeHand.cards, dealerUpcard)

    const { handsPlayed, correctCount } = useDrillStore.getState()

    useDrillStore.setState({
      drillPhase: 'showing_feedback',
      lastFeedback: {
        isCorrect,
        correctAction,
        playerAction,
        explanation,
      },
      handsPlayed: handsPlayed + 1,
      correctCount: correctCount + (isCorrect ? 1 : 0),
    })
  }

  return { dealNext, submitAction }
}
