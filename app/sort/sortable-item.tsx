'use client'

import Image from 'next/image'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { formatPictureTitle } from '@/lib/occasions'
import type { OccasionTheme } from '@/lib/occasions'
import type { Picture } from '@/lib/types'

interface SortableItemProps {
  id: string
  picture: Picture
  index: number
  isSelected: boolean
  theme: OccasionTheme
  onPick: (picture: Picture) => void
  onOpenLetter: () => void
}

function getRankBadge(index: number): { label: string; className: string } {
  if (index === 0) {
    return {
      label: '👑 1ばん',
      className: 'bg-amber-400 text-amber-950 border-amber-500/60',
    }
  }
  if (index === 1) {
    return {
      label: '🥈 2ばん',
      className: 'bg-slate-200 text-slate-800 border-slate-300',
    }
  }
  if (index === 2) {
    return {
      label: '🥉 3ばん',
      className: 'bg-orange-200 text-orange-950 border-orange-300',
    }
  }
  return {
    label: `${index + 1}ばん`,
    className: 'bg-white/90 text-slate-700 border-slate-200',
  }
}

/**
 * ドラッグ&ドロップ可能なプレゼント候補カード
 *
 * 画像領域は全面ドラッグ可能にしつつ、カード下部の「これをおねがいする！」ボタンを
 * ドラッグリスナーの外に分けて、並び替えと決定タップが干渉しないようにします。
 */
export function SortableItem({
  id,
  picture,
  index,
  isSelected,
  theme,
  onPick,
  onOpenLetter,
}: SortableItemProps): React.JSX.Element {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
  }

  const title = formatPictureTitle(picture.filename)
  const rankBadge = getRankBadge(index)

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`overflow-hidden rounded-2xl border-2 bg-white transition-shadow ${
        isSelected
          ? 'wishlist-card-selected'
          : index === 0
            ? 'border-amber-300 shadow-md'
            : 'border-slate-200/80 shadow-sm'
      } ${isDragging ? 'shadow-2xl z-20 ring-2 ring-[var(--wishlist-gold)]' : ''}`}
    >
      {/* ドラッグ可能な画像エリア */}
      <div className="relative w-full aspect-[16/10] bg-gradient-to-b from-slate-50 to-white">
        <Image
          src={picture.thumbnailPath}
          alt={title}
          fill
          className="object-contain p-2 pointer-events-none select-none"
          sizes="(max-width: 768px) 90vw, 600px"
          draggable={false}
        />

        {/* 透明なドラッグハンドル領域: コンテキストメニューを抑制しつつドラッグを受け付ける */}
        <div
          aria-label={`${title}をドラッグしてならびかえ`}
          className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing"
          style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
          {...attributes}
          {...listeners}
        />

        {/* ドラッグハンドル視覚インジケーター */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1.5 shadow-sm border border-slate-200/80 backdrop-blur-sm"
        >
          <svg
            className="h-4 w-4 text-slate-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.2}
              d="M4 8h16M4 16h16"
            />
          </svg>
        </div>

        {/* 順位バッジ */}
        <div
          className={`pointer-events-none absolute top-2.5 right-2.5 rounded-full border px-3 py-1 text-xs font-extrabold shadow-sm ${rankBadge.className}`}
        >
          {rankBadge.label}
        </div>

        {/* 選択中リボン */}
        {isSelected ? (
          <div className="pointer-events-none absolute bottom-2 left-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--wishlist-accent)] px-3 py-1 text-xs font-extrabold text-white shadow-md">
            <span aria-hidden="true">{theme.emoji}</span>
            <span>{theme.pickedButtonLabel}</span>
          </div>
        ) : null}
      </div>

      {/* 下部フッター: おもちゃ名 + おねがいボタン（ドラッグ非干渉領域） */}
      <div
        className={`flex flex-col gap-2.5 border-t px-3.5 py-3 ${
          isSelected
            ? 'border-amber-200 bg-[var(--wishlist-gold-soft)]'
            : 'border-slate-100 bg-white'
        }`}
      >
        <p className="text-sm font-bold text-slate-900 leading-snug line-clamp-2" title={title}>
          {title}
        </p>

        {isSelected ? (
          <button
            type="button"
            onClick={onOpenLetter}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--wishlist-gold)] bg-white py-2.5 text-sm font-extrabold text-[var(--wishlist-accent)] shadow-xs transition-colors hover:bg-amber-50 cursor-pointer"
          >
            <span aria-hidden="true">💌</span>
            <span>{theme.reopenLetterLabel}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onPick(picture)}
            className="wishlist-cta flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-extrabold text-white cursor-pointer"
          >
            <span aria-hidden="true">{theme.emoji}</span>
            <span>{theme.pickButtonLabel}</span>
          </button>
        )}
      </div>
    </article>
  )
}
