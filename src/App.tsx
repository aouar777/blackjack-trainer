import { useEffect } from 'react'
import { useUIStore } from './store/uiStore'
import { useDrillStore } from './store/drillStore'
import { useDrillActions } from './hooks/useDrillActions'
import { DrillTable } from './components/DrillTable/DrillTable'
import { FeedbackBanner } from './components/FeedbackBanner/FeedbackBanner'
import { ModeToggle } from './components/ModeToggle/ModeToggle'

function App() {
  const { mode } = useUIStore()
  const { handsPlayed, correctCount } = useDrillStore()
  const { dealNext } = useDrillActions()

  // Deal the first hand on mount
  useEffect(() => {
    dealNext()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pct = handsPlayed === 0 ? '0' : Math.round((correctCount / handsPlayed) * 100).toString()

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto p-4 flex flex-col gap-4">
        {/* Header row */}
        <div className="flex items-center justify-between">
          <ModeToggle />
          <span className="text-sm text-gray-600 font-medium">
            {correctCount}/{handsPlayed} correct ({pct}%)
          </span>
        </div>

        {/* Mode content */}
        {mode === 'drill' ? (
          <>
            <DrillTable />
            <FeedbackBanner />
          </>
        ) : (
          <div className="text-center p-8 text-gray-500 border border-gray-200 rounded-lg bg-white">
            Full Game Mode — Coming in Phase 3
          </div>
        )}
      </div>
    </div>
  )
}

export default App
