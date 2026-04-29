import { useEffect, useRef, useState } from 'react'
import { useBankrollStore } from '../../store/bankrollStore'
import { useBankrollActions } from '../../hooks/useBankrollActions'

// ─── Inline armed-confirm hook ───────────────────────────────────────────────
// Used for the Reset button in SettingsPanel (destructive context).
// First click arms the button for 3 seconds; second click within that window
// executes the action. Contrast with BustScreen which uses a direct single-click
// reset (recovery context — user is already bust, reset is the only sensible action).
function useArmedConfirm(onConfirm: () => void, armWindowMs = 3000) {
  const [armed, setArmed] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function handleClick() {
    if (armed) {
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = null
      setArmed(false)
      onConfirm()
    } else {
      setArmed(true)
      timerRef.current = setTimeout(() => {
        setArmed(false)
        timerRef.current = null
      }, armWindowMs)
    }
  }

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  return { armed, handleClick }
}

// ─── SettingsPanel Props ─────────────────────────────────────────────────────

interface SettingsPanelProps {
  open: boolean
  onClose: () => void
}

// ─── SettingsPanel component ─────────────────────────────────────────────────

export function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  const settings = useBankrollStore((s) => s.settings)
  const { updateSettings, resetBankroll } = useBankrollActions()
  const { armed, handleClick: handleResetClick } = useArmedConfirm(() => {
    resetBankroll()
    onClose()
  })

  // Ref for the first input — autoFocus on open
  const firstInputRef = useRef<HTMLInputElement>(null)

  // ESC closes the panel; autoFocus first input on open
  useEffect(() => {
    if (!open) return
    firstInputRef.current?.focus()

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  // ─── Field blur handlers (per-field autosave) ──────────────────────────

  function handleStartingBankrollBlur(e: React.FocusEvent<HTMLInputElement>) {
    const val = Math.max(1, Math.min(1_000_000, Math.round(parseFloat(e.target.value) || settings.startingBankroll)))
    updateSettings({ startingBankroll: val })
    e.target.value = String(val)
  }

  function handleMinBetBlur(e: React.FocusEvent<HTMLInputElement>) {
    const val = Math.max(1, Math.round(parseFloat(e.target.value) || settings.minBet))
    updateSettings({ minBet: val })
    e.target.value = String(val)
  }

  function handleMaxBetBlur(e: React.FocusEvent<HTMLInputElement>) {
    const minAllowed = settings.minBet
    const val = Math.max(minAllowed, Math.min(100_000, Math.round(parseFloat(e.target.value) || settings.maxBet)))
    updateSettings({ maxBet: val })
    e.target.value = String(val)
  }

  function handleChipDenomsBlur(e: React.FocusEvent<HTMLInputElement>) {
    const raw = e.target.value
    const parsed = raw
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !isNaN(n) && n > 0)
      .sort((a, b) => a - b)
    const final = parsed.length > 0 ? parsed : [1, 5, 25, 100, 500]
    updateSettings({ chipDenominations: final })
    e.target.value = final.join(', ')
  }

  return (
    // Backdrop — clicking outside the panel closes it
    <div
      className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center"
      onClick={onClose}
    >
      {/* Panel — stops click propagation so panel clicks don't close the modal */}
      <div
        className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm mx-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header row */}
        <div className="flex items-center justify-between mb-4">
          <h2 id="settings-title" className="text-lg font-bold text-gray-900">
            Settings
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Form fields — each field autosaves on blur */}
        <div className="flex flex-col gap-4">
          {/* Starting bankroll */}
          <div className="flex flex-col gap-1">
            <label
              htmlFor="setting-starting-bankroll"
              className="text-sm font-medium text-gray-700"
            >
              Starting bankroll ($)
            </label>
            <input
              ref={firstInputRef}
              id="setting-starting-bankroll"
              type="number"
              min={1}
              max={1_000_000}
              defaultValue={settings.startingBankroll}
              onBlur={handleStartingBankrollBlur}
              className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <p className="text-xs text-gray-400">Reset bankroll will restore to this value</p>
          </div>

          {/* Min bet */}
          <div className="flex flex-col gap-1">
            <label
              htmlFor="setting-min-bet"
              className="text-sm font-medium text-gray-700"
            >
              Minimum bet ($)
            </label>
            <input
              id="setting-min-bet"
              type="number"
              min={1}
              defaultValue={settings.minBet}
              onBlur={handleMinBetBlur}
              className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>

          {/* Max bet */}
          <div className="flex flex-col gap-1">
            <label
              htmlFor="setting-max-bet"
              className="text-sm font-medium text-gray-700"
            >
              Maximum bet ($)
            </label>
            <input
              id="setting-max-bet"
              type="number"
              min={settings.minBet}
              max={100_000}
              defaultValue={settings.maxBet}
              onBlur={handleMaxBetBlur}
              className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>

          {/* Chip denominations */}
          <div className="flex flex-col gap-1">
            <label
              htmlFor="setting-chip-denoms"
              className="text-sm font-medium text-gray-700"
            >
              Chip denominations
            </label>
            <input
              id="setting-chip-denoms"
              type="text"
              defaultValue={settings.chipDenominations.join(', ')}
              onBlur={handleChipDenomsBlur}
              placeholder="e.g. 1, 5, 25, 100, 500"
              className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <p className="text-xs text-gray-400">Comma-separated values, sorted ascending</p>
          </div>
        </div>

        {/* Destructive Reset section — separated by a divider */}
        <div className="border-t pt-4 mt-4">
          <p className="text-xs text-gray-500 mb-3">
            Resets bankroll to starting value. Settings are preserved.
          </p>
          {/* Armed double-confirm reset button (destructive context) */}
          <button
            onClick={handleResetClick}
            aria-live="polite"
            className={
              'w-full px-4 py-2 rounded-lg font-semibold text-sm ' +
              'transition-all duration-150 ease-out ' +
              'hover:scale-105 active:scale-95 ' +
              'motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 ' +
              (armed
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300')
            }
          >
            {armed ? 'Click again to confirm reset' : 'Reset bankroll'}
          </button>
        </div>
      </div>
    </div>
  )
}
