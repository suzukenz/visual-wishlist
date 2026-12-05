'use client'

import { OCCASION_LIST } from '@/lib/occasions'
import type { OccasionId } from '@/lib/types'

interface OccasionSwitcherProps {
  occasion: OccasionId
  onChange: (occasion: OccasionId) => void
  disabled?: boolean
}

/**
 * サンタさん / おたんじょうび のイベント切り替えスイッチャー
 */
export function OccasionSwitcher({
  occasion,
  onChange,
  disabled = false,
}: OccasionSwitcherProps): React.JSX.Element {
  return (
    <div
      role="group"
      aria-label="イベントのきりかえ"
      className="inline-flex shrink-0 items-center rounded-full bg-black/25 p-1 backdrop-blur-sm border border-white/20"
    >
      {OCCASION_LIST.map((item) => {
        const active = item.id === occasion
        return (
          <button
            key={item.id}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => {
              if (!active) {
                onChange(item.id)
              }
            }}
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed ${
              active
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-white/85 hover:text-white'
            }`}
          >
            <span aria-hidden="true">{item.emoji}</span>
            <span>{item.shortLabel}</span>
          </button>
        )
      })}
    </div>
  )
}
