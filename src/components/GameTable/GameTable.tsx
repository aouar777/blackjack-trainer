import { useEffect } from 'react'
import { useGameStore } from '../../store/gameStore'
import { useGameActions } from '../../hooks/useGameActions'
import { DealerArea } from './DealerArea'
import { PlayerArea } from './PlayerArea'
import { ActionButtons } from './ActionButtons'
import { GameFeedbackBanner } from './GameFeedbackBanner'
import { OutcomeBanner } from './OutcomeBanner'

export function GameTable() {
  const { gamePhase } = useGameStore()
  const { dealNext } = useGameActions()

  // Deal the first hand on mount, but only if we're idle (preserves state when toggling)
  useEffect(() => {
    if (gamePhase === 'idle') {
      dealNext()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="flex flex-col gap-4">
      <DealerArea />
      <PlayerArea />
      <ActionButtons />
      <GameFeedbackBanner />
      <OutcomeBanner />
    </div>
  )
}
