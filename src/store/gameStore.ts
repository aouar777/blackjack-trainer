import { create } from 'zustand'
import type { GameState, PlayerAction } from '../engine/gameState'
import type { Action } from '../engine/strategy'

export type GameModePhase =
  | 'idle'
  | 'player_turn'
  | 'dealer_reveal'
  | 'dealer_play'
  | 'outcome'
  | 'natural'

export interface GameFeedback {
  handIndex: number
  isCorrect: boolean
  correctAction: Action
  playerAction: PlayerAction
  explanation: string
}

interface GameStore {
  gamePhase: GameModePhase
  gameState: GameState | null
  feedbackHistory: GameFeedback[]
  lastFeedback: GameFeedback | null
}

export const useGameStore = create<GameStore>()(() => ({
  gamePhase: 'idle',
  gameState: null,
  feedbackHistory: [],
  lastFeedback: null,
}))
