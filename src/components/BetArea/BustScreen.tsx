import { useBankrollActions } from '../../hooks/useBankrollActions'

// BustScreen: shown when bankroll < settings.minBet (can't afford even the minimum bet).
// Uses a DIRECT (single-click) reset — this is a RECOVERY action, not a destructive one.
// Contrast with SettingsPanel's Reset button which uses the 3-second armed double-confirm
// pattern (destructive context: you're choosing to wipe your current bankroll).
export function BustScreen() {
  const { resetBankroll } = useBankrollActions()
  return (
    <div className="rounded-xl p-6 bg-red-50 border border-red-200 text-center">
      <p className="text-lg font-bold text-red-800 mb-2">You&apos;re bust!</p>
      <p className="text-sm text-gray-600 mb-4">
        Your bankroll has run out. Reset to start again.
      </p>
      <button
        onClick={resetBankroll}
        className={
          'px-4 py-2 bg-red-600 text-white rounded-lg font-semibold ' +
          'transition-all duration-150 ease-out ' +
          'hover:bg-red-700 hover:scale-105 hover:shadow-md ' +
          'active:scale-95 active:shadow-sm ' +
          'motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100'
        }
      >
        Reset bankroll
      </button>
    </div>
  )
}
