import {
  createInitialState,
  dealHand,
  afterDeal,
  playerHit,
  playerStand,
  playerDouble,
  playerSplit,
  dealerDrawOne,
  dealerShouldHit,
  resolveOutcomes,
  getAvailableActions,
} from '../engine/gameState'
import type { PlayerAction, GameState, HandOutcome } from '../engine/gameState'
import { getCorrectAction } from '../engine/strategy'
import type { Action } from '../engine/strategy'
import { getExplanation } from '../data/explanations'
import { useGameStore } from '../store/gameStore'
import type { GameFeedback } from '../store/gameStore'
import { useBankrollStore } from '../store/bankrollStore'

// ---------------------------------------------------------------------------
// Module-scoped timer — NOT useRef.
// useGameActions is called from multiple components (GameTable, ActionButtons,
// OutcomeBanner). Each call produces a fresh closure, so a useRef inside would
// not be shared across consumers. Module scope is the simplest correct shape.
// ---------------------------------------------------------------------------
let dealerTimerId: ReturnType<typeof setTimeout> | null = null

export function cancelDealerTimer(): void {
  if (dealerTimerId !== null) {
    clearTimeout(dealerTimerId)
    dealerTimerId = null
  }
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export const DEALER_HIT_DELAY_MS = 400  // initial reveal pause (existing constant — keep)
export const DEALER_DRAW_DELAY_MS = 600 // between-draws pacing (new)

// ---------------------------------------------------------------------------
// Module-scope bankroll helpers
// These are module-scope mirrors of useBankrollActions for non-React contexts
// (scheduleNextDraw is module-scope and cannot use hooks). The hook version in
// useBankrollActions.ts remains the public API for components and dealNext.
// ---------------------------------------------------------------------------

/** Module-scope mirror of useBankrollActions.deductBetOnDeal */
function deductBetOnDealModule(): void {
  const { bankroll, currentBet } = useBankrollStore.getState()
  if (currentBet == null) return
  useBankrollStore.setState({ bankroll: bankroll - currentBet, handBets: [currentBet] })
}

/**
 * Module-scope mirror of useBankrollActions.creditOutcomes (used from
 * scheduleNextDraw). Credits bankroll only — does NOT clear currentBet/handBets.
 * Those are cleared by the next placeBet via clearBets() so OutcomeBanner can
 * render a ChipStack from the still-present handBets during the outcome phase.
 */
function creditOutcomesModule(outcomes: (HandOutcome | null)[]): void {
  const { handBets } = useBankrollStore.getState()
  let credit = 0
  outcomes.forEach((outcome, i) => {
    const bet = handBets[i] ?? 0
    switch (outcome) {
      case 'player_blackjack': credit += Math.floor(bet * 2.5); break
      case 'player_win':       credit += bet * 2;               break
      case 'push':             credit += bet * 1;               break
      case 'dealer_blackjack':
      case 'dealer_win':
      case 'player_bust':
      case null:               break
    }
  })
  const { bankroll } = useBankrollStore.getState()
  useBankrollStore.setState({ bankroll: bankroll + credit })
}

// ---------------------------------------------------------------------------

function playerActionToStrategyAction(action: PlayerAction): Action {
  switch (action) {
    case 'hit':    return 'H'
    case 'stand':  return 'S'
    case 'double': return 'D'
    case 'split':  return 'P'
  }
}

function startDealerLoop(
  state: GameState,
  history: GameFeedback[],
  lastFb: GameFeedback | null,
): void {
  // 1) Set phase to dealer_play and reveal hole card immediately
  const revealed: GameState = { ...state, dealerHoleCardRevealed: true }
  useGameStore.setState({
    gamePhase: 'dealer_play',
    gameState: revealed,
    feedbackHistory: history,
    lastFeedback: lastFb,
  })
  // 2) Schedule first draw (or finish if dealer should not hit)
  scheduleNextDraw(revealed, history, lastFb)
}

function scheduleNextDraw(
  state: GameState,
  history: GameFeedback[],
  lastFb: GameFeedback | null,
): void {
  if (!dealerShouldHit(state)) {
    const withOutcomes = resolveOutcomes(state)
    // Bankroll: credit BEFORE phase flip so any subscriber reading both stores
    // after the flip sees consistent state (credit first, then outcome phase)
    creditOutcomesModule(withOutcomes.outcomes)
    useGameStore.setState({
      gamePhase: 'outcome',
      gameState: withOutcomes,
      feedbackHistory: history,
      lastFeedback: lastFb,
    })
    dealerTimerId = null
    return
  }
  const delay = prefersReducedMotion() ? 0 : DEALER_DRAW_DELAY_MS
  dealerTimerId = setTimeout(() => {
    // Race guard: if mode switched mid-flight, phase is no longer dealer_play
    if (useGameStore.getState().gamePhase !== 'dealer_play') {
      dealerTimerId = null
      return
    }
    const next = dealerDrawOne(state)
    useGameStore.setState({ gameState: next })
    scheduleNextDraw(next, history, lastFb)
  }, delay)
}

export function useGameActions() {
  function dealNext() {
    // Defensive cleanup before any new hand starts
    cancelDealerTimer()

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
      // Bankroll: deduct THEN credit immediately for naturals (no scheduleNextDraw runs)
      // Both are synchronous so order is deterministic
      deductBetOnDealModule()
      creditOutcomesModule(dealt.outcomes)
      return
    }

    useGameStore.setState({
      gamePhase: 'player_turn',
      gameState: dealt,
      feedbackHistory: [],
      lastFeedback: null,
    })
    // Bankroll: deduct on deal; credit fires later in scheduleNextDraw resolve branch
    deductBetOnDealModule()
  }

  function submitAction(playerAction: PlayerAction) {
    const { gamePhase, gameState, feedbackHistory } = useGameStore.getState()
    if (gamePhase !== 'player_turn' || !gameState) return

    const activeHand = gameState.playerHands[gameState.activeHandIndex]
    const dealerUpcard = gameState.dealerHand.cards[0]
    const rawCorrectAction = getCorrectAction(activeHand.cards, dealerUpcard)
    const available = getAvailableActions(gameState)

    // Substitute H for D when double is not available (e.g., 3-card hand) OR bankroll insufficient
    // Substitute H for P when split is not available (e.g., already at 4 hands) OR bankroll insufficient
    // getCorrectAction returns the pure strategy action — caller is responsible for availability
    // Extended from Bug C contract: affordability is a third reason for unavailability
    const { bankroll, handBets, currentBet } = useBankrollStore.getState()
    const activeBet = handBets[gameState.activeHandIndex] ?? currentBet ?? 0

    let effectiveCorrect: Action = rawCorrectAction
    if (rawCorrectAction === 'D' && (!available.includes('double') || bankroll < activeBet)) {
      effectiveCorrect = 'H'
    } else if (rawCorrectAction === 'P' && (!available.includes('split') || bankroll < (currentBet ?? 0))) {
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
      case 'double':
        newEngineState = playerDouble(gameState)
        // Per-hand bet tracking: double the active hand's bet AND deduct matching amount
        {
          const { bankroll: br, handBets: hb } = useBankrollStore.getState()
          const idx = gameState.activeHandIndex
          const originalBet = hb[idx] ?? 0
          const newHandBets = hb.map((b, i) => (i === idx ? b * 2 : b))
          useBankrollStore.setState({ bankroll: br - originalBet, handBets: newHandBets })
        }
        break
      case 'split':
        newEngineState = playerSplit(gameState)
        // Insert second bet at activeHandIndex+1 to mirror engine's hand insertion
        {
          const { bankroll: br, handBets: hb, currentBet: cb } = useBankrollStore.getState()
          if (cb != null) {
            const idx = gameState.activeHandIndex
            const newHandBets = [...hb.slice(0, idx + 1), cb, ...hb.slice(idx + 1)]
            useBankrollStore.setState({ bankroll: br - cb, handBets: newHandBets })
          }
        }
        break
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
      // Brief reveal pause, then start per-card dealer loop
      cancelDealerTimer()
      const initialDelay = prefersReducedMotion() ? 0 : DEALER_HIT_DELAY_MS
      dealerTimerId = setTimeout(
        () => startDealerLoop(newEngineState, updatedHistory, feedback),
        initialDelay,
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
