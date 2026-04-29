import { describe, it, expect, beforeEach } from 'vitest'
import { useGameStore } from '../gameStore'

describe('useGameStore', () => {
  beforeEach(() => {
    useGameStore.setState({
      gamePhase: 'idle',
      gameState: null,
      feedbackHistory: [],
      lastFeedback: null,
    })
  })

  it('starts in idle with null gameState and empty feedback', () => {
    const s = useGameStore.getState()
    expect(s.gamePhase).toBe('idle')
    expect(s.gameState).toBeNull()
    expect(s.feedbackHistory).toEqual([])
    expect(s.lastFeedback).toBeNull()
  })

  it('exposes no built-in actions (state only)', () => {
    const s = useGameStore.getState() as unknown as Record<string, unknown>
    // Only the four data fields should exist; no setter functions.
    const fnKeys = Object.keys(s).filter(k => typeof s[k] === 'function')
    expect(fnKeys).toEqual([])
  })
})
