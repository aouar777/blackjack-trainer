// ---------------------------------------------------------------------------
// ChipStack — purely presentational stacked-chip visual with dollar total.
//
// Reads NO store. Reads NO context. Accepts a single `amount: number` prop
// (and optional className for layout overrides). Returns null when amount=0
// so split-bet edge cases don't show empty stacks.
//
// Visual: 3 small overlapping chip circles with classic poker palette
// (red / blue / amber). Stack-depth illusion via per-circle vertical offset.
// Dollar total uses toLocaleString('en-US') for thousands separator (matches
// BankrollChip formatting).
// ---------------------------------------------------------------------------

interface ChipStackProps {
  amount: number
  className?: string
}

export function ChipStack({ amount, className = '' }: ChipStackProps) {
  if (amount === 0) return null
  return (
    <div
      className={`inline-flex items-center gap-2 ${className}`}
      aria-label={`Bet $${amount}`}
    >
      {/* Stacked chips visual: 3 overlapping circles for poker-table feel.
          Layered bottom-up: red base, blue middle, amber top. */}
      <div className="relative w-4 h-6 flex-shrink-0">
        <span className="absolute left-0 bottom-0 w-4 h-4 rounded-full bg-red-500 border border-red-700 shadow-sm" />
        <span className="absolute left-0 bottom-1 w-4 h-4 rounded-full bg-blue-500 border border-blue-700 shadow-sm" />
        <span className="absolute left-0 bottom-2 w-4 h-4 rounded-full bg-amber-400 border border-amber-600 shadow-sm" />
      </div>
      <span className="text-sm font-semibold text-gray-800">
        ${amount.toLocaleString('en-US')}
      </span>
    </div>
  )
}
