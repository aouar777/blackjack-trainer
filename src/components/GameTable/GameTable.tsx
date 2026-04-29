import { DealerArea } from './DealerArea'
import { PlayerArea } from './PlayerArea'
import { ActionButtons } from './ActionButtons'
import { GameFeedbackBanner } from './GameFeedbackBanner'
import { OutcomeBanner } from './OutcomeBanner'
import { BetArea } from '../BetArea/BetArea'

// NOTE: The auto-deal useEffect (previously: if (gamePhase === 'idle') dealNext())
// has been intentionally REMOVED. BetPicker → "Deal Hand" is the ONLY entry point
// for dealNext in game mode. Auto-dealing is incompatible with the bet-before-deal
// flow (locked decision; see RESEARCH.md Pitfall 7 and 04-03 locked_decisions).

export function GameTable() {
  return (
    <div className="flex flex-col gap-4">
      <DealerArea />
      <PlayerArea />
      <ActionButtons />
      <GameFeedbackBanner />
      <OutcomeBanner />
      <BetArea />
    </div>
  )
}
