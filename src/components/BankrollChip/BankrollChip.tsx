import { useBankrollStore } from '../../store/bankrollStore'

export function BankrollChip() {
  const bankroll = useBankrollStore((s) => s.bankroll)
  return (
    <span className="text-sm font-semibold text-gray-800 bg-gray-100 rounded-full px-3 py-1 border border-gray-200">
      Bankroll: ${bankroll.toLocaleString('en-US')}
    </span>
  )
}
