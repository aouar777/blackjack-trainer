import { hardTotals, softTotals, pairs } from '../../data/basicStrategy';
import type { Action } from '../../data/basicStrategy';
import type { HighlightKey } from '../../hooks/useStrategyHighlight';

interface StrategyChartProps {
  highlight: HighlightKey | null;
}

const ACTION_COLORS: Record<Action, string> = {
  H: 'bg-red-200 text-red-800',
  S: 'bg-green-200 text-green-800',
  D: 'bg-yellow-200 text-yellow-800',
  P: 'bg-blue-200 text-blue-800',
};

const DEALER_KEYS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const DEALER_LABELS: Record<number, string> = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6',
  7: '7', 8: '8', 9: '9', 10: '10', 11: 'A',
};

interface SubTableProps {
  title: string;
  tableType: 'hard' | 'soft' | 'pair';
  rows: number[];
  rowLabels?: Record<number, string>;
  data: Record<number, Record<number, Action>>;
  highlight: HighlightKey | null;
}

function SubTable({ title, tableType, rows, rowLabels, data, highlight }: SubTableProps) {
  return (
    <div className="mb-6">
      <h3 className="text-sm font-semibold text-gray-700 mb-1">{title}</h3>
      <div className="overflow-x-auto">
        <table className="border-collapse text-xs font-mono">
          <thead>
            <tr>
              <th className="bg-gray-100 font-semibold text-gray-700 border border-gray-300 px-1.5 py-1 text-right pr-2 whitespace-nowrap">
                P \ D
              </th>
              {DEALER_KEYS.map(dk => (
                <th
                  key={dk}
                  className="bg-gray-100 font-semibold text-gray-700 border border-gray-300 px-1.5 py-1 text-center"
                >
                  {DEALER_LABELS[dk]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(playerKey => (
              <tr key={playerKey}>
                <td className="bg-gray-50 font-semibold text-gray-700 border border-gray-300 px-1.5 py-1 text-right pr-2">
                  {rowLabels ? rowLabels[playerKey] : playerKey}
                </td>
                {DEALER_KEYS.map(dk => {
                  const action = data[playerKey]?.[dk];
                  if (!action) return <td key={dk} className="border border-gray-300 px-1.5 py-1 text-center" />;

                  const isHighlighted =
                    highlight !== null &&
                    highlight.tableType === tableType &&
                    highlight.playerKey === playerKey &&
                    highlight.dealerKey === dk;

                  return (
                    <td
                      key={dk}
                      className={`border border-gray-300 px-1.5 py-1 text-center ${ACTION_COLORS[action]} ${
                        isHighlighted ? 'ring-2 ring-black ring-inset font-bold scale-110 z-10 relative' : ''
                      }`}
                    >
                      {action}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const HARD_ROWS = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
const SOFT_ROWS = [13, 14, 15, 16, 17, 18, 19, 20];
const PAIR_ROWS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const PAIR_ROW_LABELS: Record<number, string> = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6',
  7: '7', 8: '8', 9: '9', 10: '10', 11: 'A',
};

export function StrategyChart({ highlight }: StrategyChartProps) {
  return (
    <div>
      <SubTable
        title="Hard Totals"
        tableType="hard"
        rows={HARD_ROWS}
        data={hardTotals}
        highlight={highlight}
      />
      <SubTable
        title="Soft Totals"
        tableType="soft"
        rows={SOFT_ROWS}
        data={softTotals}
        highlight={highlight}
      />
      <SubTable
        title="Pairs"
        tableType="pair"
        rows={PAIR_ROWS}
        rowLabels={PAIR_ROW_LABELS}
        data={pairs}
        highlight={highlight}
      />
    </div>
  );
}
