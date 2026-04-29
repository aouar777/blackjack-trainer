import {
  createInitialState,
  dealHand,
  afterDeal,
  playerHit,
  playerStand,
  playerDouble,
  playerSplit,
  dealerPlay,
  resolveOutcomes,
  getAvailableActions,
} from '../engine/gameState'
import type { PlayerAction, GameState } from '../engine/gameState'
import { getCorrectAction } from '../engine/strategy'
import type { Action } from '../engine/strategy'
import { getExplanation } from '../data/explanations'
import { useGameStore } from '../store/gameStore'
import type { GameFeedback } from '../store/gameStore'

export const DEALER_HIT_DELAY_MS = 400

function playerActionToStrategyAction(action: PlayerAction): Action {
  switch (action) {
    case 'hit':    return 'H'
    case 'stand':  return 'S'
    case 'double': return 'D'
    case 'split':  return 'P'
  }
}

function runDealerPlay(
  state: GameState,
  history: GameFeedback[],
  lastFb: GameFeedback | null,
): void {
  const afterDealer = dealerPlay(state)
  const withOutcomes = resolveOutcomes(afterDealer)
  useGameStore.setState({
    gamePhase: 'outcome',
    gameState: withOutcomes,
    feedbackHistory: history,
    lastFeedback: lastFb,
  })
}

export function useGameActions() {
  function dealNext() {
    const current = useGameStore.getState()
    const state = current.gameState ?? createInitialState()
    const dealt = afterDeal(dealHand(state))

    // Natural: player or dealer blackjack detected by afterDeal (phase === 'resolving')
    if (dealt.phase === 'resolving') {
      useGameStore.setState({
        gamePhase: 'natural',
        gameState: dealt,
        feedbackHistory: [],
        lastFeedback: null,
      })
      return
    }

    useGameStore.setState({
      gamePhase: 'player_turn',
      gameState: dealt,
      feedbackHistory: [],
      lastFeedback: null,
    })
  }

  function submitAction(playerAction: PlayerAction) {
    const { gamePhase, gameState, feedbackHistory } = useGameStore.getState()
    if (gamePhase !== 'player_turn' || !gameState) return

    const activeHand = gameState.playerHands[gameState.activeHandIndex]
    const dealerUpcard = gameState.dealerHand.cards[0]
    const rawCorrectAction = getCorrectAction(activeHand.cards, dealerUpcard)
    const available = getAvailableActions(gameState)

    // Substitute H for D when double is not available (e.g., 3-card hand)
    // Substitute H for P when split is not available (e.g., already at 4 hands)
    // getCorrectAction returns the pure strategy action — caller is responsible for availability
    let effectiveCorrect: Action = rawCorrectAction
    if (rawCorrectAction === 'D' && !available.includes('double')) {
      effectiveCorrect = 'H'
    } else if (rawCorrectAction === 'P' && !available.includes('split')) {
      effectiveCorrect = 'H'
    }

    const playerStrategyAction = playerActionToStrategyAction(playerAction)
    const isCorrect = playerStrategyAction === effectiveCorrect
    const explanation = getExplanation(activeHand.cards, dealerUpcard)

    const feedback: GameFeedback = {
      handIndex: gameState.activeHandIndex,
      isCorrect,
      correctAction: effectiveCorrect,
      playerAction,
      explanation,
    }

    // Apply the player action to the engine state
    let newEngineState: GameState
    switch (playerAction) {
      case 'hit':    newEngineState = playerHit(gameState);    break
      case 'stand':  newEngineState = playerStand(gameState);  break
      case 'double': newEngineState = playerDouble(gameState); break
      case 'split':  newEngineState = playerSplit(gameState);  break
    }

    const updatedHistory = [...feedbackHistory, feedback]

    // Engine transitions to dealer_turn when all player hands are resolved
    if (newEngineState.phase === 'dealer_turn') {
      useGameStore.setState({
        gamePhase: 'dealer_reveal',
        gameState: newEngineState,
        feedbackHistory: updatedHistory,
        lastFeedback: feedback,
      })
      // Brief reveal pause then run dealer sequence
      setTimeout(
        () => runDealerPlay(newEngineState, updatedHistory, feedback),
        DEALER_HIT_DELAY_MS,
      )
    } else {
      // Still in player_turn (hit non-bust, split created new hand, advance to next split hand)
      useGameStore.setState({
        gamePhase: 'player_turn',
        gameState: newEngineState,
        feedbackHistory: updatedHistory,
        lastFeedback: feedback,
      })
    }
  }

  return { dealNext, submitAction }
}
