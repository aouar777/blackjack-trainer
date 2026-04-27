import { create } from 'zustand'
import type { GameState, PlayerAction } from '../engine/gameState'
import type { Action } from '../engine/strategy'

interface Feedback {
  isCorrect: boolean
  correctAction: Action
  playerAction: PlayerAction
  explanation: string
}

interface DrillStore {
  drillPhase: 'dealing' | 'awaiting_action' | 'showing_feedback'
  gameState: GameState | null
  lastFeedback: Feedback | null
  handsPlayed: number
  correctCount: number
}

export const useDrillStore = create<DrillStore>()(() => ({
  drillPhase: 'dealing',
  gameState: null,
  lastFeedback: null,
  handsPlayed: 0,
  correctCount: 0,
}))
