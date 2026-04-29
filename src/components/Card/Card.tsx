import type { CSSProperties } from 'react'
import type { Rank, Suit } from '../../engine/card'

const SUIT_GLYPH: Record<Suit, string> = {
  spades: '♠',
  clubs: '♣',
  hearts: '♥',
  diamonds: '♦',
}
const SUIT_IS_RED: Record<Suit, boolean> = {
  spades: false, clubs: false, hearts: true, diamonds: true,
}

export interface CardProps {
  rank: Rank
  suit: Suit
  faceDown?: boolean
  isNew?: boolean
  size?: 'sm' | 'md' | 'lg'
  animationDelayMs?: number
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<CardProps['size']>, string> = {
  // outer wrapper sizing — width drives aspect ratio via aspect-[2/3]
  sm: 'w-10 sm:w-12',
  md: 'w-14 sm:w-16 md:w-20',
  lg: 'w-20 sm:w-24 md:w-28',
}

export function Card({
  rank,
  suit,
  faceDown = false,
  isNew = false,
  size = 'md',
  animationDelayMs,
  className = '',
}: CardProps) {
  const glyph = SUIT_GLYPH[suit]
  const isRed = SUIT_IS_RED[suit]
  const colorClass = isRed ? 'text-red-600' : 'text-gray-900'

  const wrapperClasses = [
    'card-flip-container',
    SIZE_CLASSES[size],
    'aspect-[2/3]',
    'shrink-0',
    isNew ? 'card-deal-in' : '',
    className,
  ].filter(Boolean).join(' ')

  const innerClasses = [
    'card-flip-inner',
    faceDown ? 'is-face-down' : '',
  ].filter(Boolean).join(' ')

  const inlineStyle: CSSProperties | undefined =
    animationDelayMs !== undefined
      ? { animationDelay: `${animationDelayMs}ms` }
      : undefined

  return (
    <div
      className={wrapperClasses}
      style={inlineStyle}
      aria-label={faceDown ? 'Face-down card' : `${rank} of ${suit}`}
      data-testid="card"
      data-rank={rank}
      data-suit={suit}
      data-face-down={faceDown ? 'true' : 'false'}
    >
      <div className={innerClasses}>
        {/* FACE (front) */}
        <div
          className={
            'card-face bg-white shadow-md ring-1 ring-gray-200 ' +
            'flex items-center justify-center rounded-xl'
          }
        >
          <div className={'flex flex-col items-center justify-center ' + colorClass}>
            <span className="text-2xl sm:text-3xl md:text-4xl font-bold leading-none tabular-nums">
              {rank}
            </span>
            <span className="text-2xl sm:text-3xl md:text-4xl leading-none mt-1">
              {glyph}
            </span>
          </div>
        </div>

        {/* BACK */}
        <div
          className={
            'card-back rounded-xl shadow-md ring-1 ring-indigo-900/30 ' +
            'bg-gradient-to-br from-indigo-700 via-indigo-800 to-indigo-900 ' +
            'flex items-center justify-center'
          }
        >
          {/* Minimal geometric pattern — concentric diamond, no branded text */}
          <svg
            viewBox="0 0 40 60"
            className="w-2/3 h-2/3 opacity-30 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <rect x="6" y="9" width="28" height="42" rx="3" />
            <rect x="11" y="14" width="18" height="32" rx="2" />
            <line x1="20" y1="14" x2="20" y2="46" />
            <line x1="11" y1="30" x2="29" y2="30" />
          </svg>
        </div>
      </div>
    </div>
  )
}
