import { useState } from 'react'
import { useBankrollStore } from '../../store/bankrollStore'
import { useBankrollActions, clampBetToBankroll } from '../../hooks/useBankrollActions'
import { useGameActions } from '../../hooks/useGameActions'
import type { BankrollSettings } from '../../store/bankrollStore'

// ---------------------------------------------------------------------------
// Exported helper — validates a bet amount against bankroll + settings.
// Tested directly by BetPicker.test.tsx (no @testing-library/react required).
// ---------------------------------------------------------------------------
export interface BetValidationResult {
  valid: boolean
  reason: string | null
}

export function validateBet(
  amount: number,
  bankroll: number,
  settings: BankrollSettings,
): BetValidationResult {
  const rounded = Math.round(amount)
  if (isNaN(rounded) || rounded <= 0) {
    return { valid: false, reason: `Bet must be between $${settings.minBet} and $${settings.maxBet}` }
  }
  if (rounded < settings.minBet) {
    return { valid: false, reason: `Bet must be at least $${settings.minBet}` }
  }
  if (rounded > settings.maxBet) {
    return { valid: false, reason: `Bet must be at most $${settings.maxBet}` }
  }
  if (rounded > bankroll) {
    return { valid: false, reason: `Bet exceeds bankroll ($${bankroll.toLocaleString('en-US')})` }
  }
  return { valid: true, reason: null }
}

// ---------------------------------------------------------------------------
// BetPicker component
// ---------------------------------------------------------------------------

const baseChipBtn =
  'px-3 py-2 rounded-lg font-semibold text-sm shadow-sm transition-all duration-150 ease-out ' +
  'hover:scale-105 hover:shadow-md active:scale-95 ' +
  'disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none disabled:shadow-none ' +
  'motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100'

export function BetPicker() {
  const bankroll = useBankrollStore((s) => s.bankroll)
  const settings = useBankrollStore((s) => s.settings)
  // lastBet seeds the initial selectedAmount via clampBetToBankroll. BetArea
  // unmounts BetPicker during play and re-mounts on the next bet-eligible phase,
  // so useState's initial-value-only semantics is exactly the right behavior here.
  const lastBet = useBankrollStore((s) => s.lastBet)
  const { placeBet } = useBankrollActions()
  const { dealNext } = useGameActions()

  // Pre-select the most recent bet if it still fits; otherwise pick the
  // largest affordable chip (or fall back to minBet). Per QUICK-PERSIST-LAST-BET.
  const defaultAmount = clampBetToBankroll(lastBet, bankroll, settings)

  const [selectedAmount, setSelectedAmount] = useState<number>(defaultAmount)
  const [customInput, setCustomInput] = useState<string>('')

  const effectiveAmount = customInput !== '' ? parseFloat(customInput) : selectedAmount
  const validation = validateBet(effectiveAmount, bankroll, settings)
  const dealDisabled = !validation.valid

  function handleChipClick(denom: number) {
    setSelectedAmount(denom)
    setCustomInput('')
  }

  function handleCustomChange(e: React.ChangeEvent<HTMLInputElement>) {
    setCustomInput(e.target.value)
  }

  function handleCustomBlur() {
    if (customInput !== '') {
      const rounded = Math.round(parseFloat(customInput))
      if (!isNaN(rounded)) {
        setCustomInput(String(rounded))
      }
    }
  }

  function handleDeal() {
    if (dealDisabled) return
    const rounded = Math.round(effectiveAmount)
    placeBet(rounded)
    dealNext()
  }

  return (
    <div
      aria-label="Place bet"
      className="rounded-xl p-4 bg-white border border-gray-200 shadow-sm flex flex-col gap-3"
    >
      <p className="font-semibold text-gray-700 text-sm uppercase tracking-wide">Place your bet</p>

      {/* Chip quick-pick buttons */}
      <div className="flex flex-wrap gap-2">
        {settings.chipDenominations.map((denom) => {
          const chipDisabled = denom > bankroll || denom > settings.maxBet
          const isSelected = customInput === '' && selectedAmount === denom
          return (
            <button
              key={denom}
              onClick={() => handleChipClick(denom)}
              disabled={chipDisabled}
              aria-label={`Bet $${denom}`}
              className={
                `${baseChipBtn} bg-gray-100 text-gray-800 hover:bg-gray-200 ` +
                (isSelected ? 'ring-2 ring-blue-500 bg-blue-50 text-blue-700' : '')
              }
            >
              ${denom.toLocaleString('en-US')}
            </button>
          )
        })}
      </div>

      {/* Custom amount input */}
      <div className="flex flex-col gap-1">
        <label htmlFor="custom-bet" className="text-xs text-gray-500 font-medium">
          Custom amount
        </label>
        <input
          id="custom-bet"
          type="number"
          min={settings.minBet}
          max={Math.min(settings.maxBet, bankroll)}
          step="1"
          value={customInput}
          onChange={handleCustomChange}
          onBlur={handleCustomBlur}
          aria-label="Custom bet amount"
          placeholder={`$${settings.minBet}–$${Math.min(settings.maxBet, bankroll).toLocaleString('en-US')}`}
          className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        {/* Validation message */}
        {validation.reason && (
          <p className="text-xs text-red-600" role="alert">
            {validation.reason}
          </p>
        )}
      </div>

      {/* Deal Hand button */}
      <button
        onClick={handleDeal}
        disabled={dealDisabled}
        aria-label="Deal hand"
        className={
          'px-4 py-2 rounded-lg font-semibold text-white shadow-sm ' +
          'bg-gray-800 hover:bg-gray-700 ' +
          'transition-all duration-150 ease-out ' +
          'hover:scale-105 hover:shadow-md active:scale-95 active:shadow-sm ' +
          'disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none disabled:shadow-none ' +
          'motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100'
        }
      >
        Deal Hand
      </button>
    </div>
  )
}
