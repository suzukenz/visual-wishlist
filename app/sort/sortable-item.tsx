'use client'

import { useRef } from 'react'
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
  onPreview: (picture: Picture) => void
}

function getRankBadge(index: number): { label: string; className: string } {
  if (index === 0) {
    return {
      label: '👑1',
      className: 'bg-amber-400 text-amber-950 border-amber-500/70',
    }
  }
  if (index === 1) {
    return {
      label: '🥈2',
      className: 'bg-slate-200 text-slate-800 border-slate-300',
    }
  }
  if (index === 2) {
    return {
      label: '🥉3',
      className: 'bg-orange-200 text-orange-950 border-orange-300',
    }
  }
  return {
    label: `${index + 1}`,
    className: 'bg-white/95 text-slate-700 border-slate-200',
  }
}

/**
 * ドラッグ&ドロップ可能なコンパクト横型プレゼントカード
 *
 * 左側のハンドル＋サムネイル領域は、ドラッグで並び替え・8px未満のタップで拡大表示を行います。
 * 右側の商品名・ボタン領域は通常スクロールおよび決定タップと干渉しないように分離しています。
 */
export function SortableItem({
  id,
  picture,
  index,
  isSelected,
  theme,
  onPick,
  onOpenLetter,
  onPreview,
}: SortableItemProps): React.JSX.Element {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  })
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null)

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
  }

  const title = formatPictureTitle(picture.filename)
  const rankBadge = getRankBadge(index)

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>): void => {
    pointerStartRef.current = { x: event.clientX, y: event.clientY }
    listeners?.onPointerDown?.(event)
  }

  const handleThumbnailClick = (event: React.MouseEvent<HTMLButtonElement>): void => {
    if (isDragging) {
      return
    }
    const start = pointerStartRef.current
    pointerStartRef.current = null
    if (start && event.detail !== 0) {
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y)
      if (moved >= 8) {
        return
      }
    }
    onPreview(picture)
  }

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`flex items-stretch overflow-hidden rounded-2xl border-2 bg-white transition-shadow ${
        isSelected
          ? 'wishlist-card-selected'
          : index === 0
            ? 'border-amber-300 shadow-sm'
            : 'border-slate-200/80 shadow-xs'
      } ${isDragging ? 'shadow-2xl z-20 ring-2 ring-[var(--wishlist-gold)]' : ''}`}
    >
      {/* 左側: ドラッグハンドル＋サムネイル（ドラッグで並び替え・タップで拡大） */}
      <button
        type="button"
        {...attributes}
        {...listeners}
        onPointerDown={handlePointerDown}
        onClick={handleThumbnailClick}
        aria-label={`${title}のしゃしんをおおきくみる・ドラッグしてならびかえ`}
        className="relative flex shrink-0 items-center gap-1.5 bg-slate-50/90 py-1.5 pl-1.5 pr-2 touch-none cursor-pointer active:cursor-grabbing select-none text-left"
        style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
      >
        <div aria-hidden="true" className="flex flex-col items-center justify-center px-0.5 text-slate-400">
          <svg
            className="h-4 w-4"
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

        <div className="relative h-20 w-24 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <Image
            src={picture.thumbnailPath}
            alt={title}
            fill
            className="object-contain p-1 pointer-events-none select-none"
            sizes="100px"
            draggable={false}
          />
          <span
            className={`pointer-events-none absolute top-1 left-1 rounded-full border px-1.5 py-0.5 text-[10px] leading-none font-extrabold shadow-xs ${rankBadge.className}`}
          >
            {rankBadge.label}
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-1 bottom-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow-xs border border-slate-200/80"
          >
            <svg
              className="h-3 w-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.4}
                d="M21 21l-4.35-4.35m1.35-5.15a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z"
              />
            </svg>
          </span>
        </div>
      </button>

      {/* 右側: 商品名 + おねがいボタン（スクロール・タップ領域） */}
      <div
        className={`flex min-w-0 flex-1 flex-col justify-between gap-1.5 px-3 py-2 ${
          isSelected ? 'bg-[var(--wishlist-gold-soft)]' : 'bg-white'
        }`}
      >
        <div className="flex items-start justify-between gap-1.5">
          <p className="text-[13px] font-bold text-slate-900 leading-snug line-clamp-2" title={title}>
            {title}
          </p>
          {isSelected ? (
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--wishlist-accent)] px-2 py-0.5 text-[10px] font-extrabold text-white">
              {theme.emoji} えらびちゅう
            </span>
          ) : null}
        </div>

        <div className="flex justify-end">
          {isSelected ? (
            <button
              type="button"
              onClick={onOpenLetter}
              className="inline-flex items-center justify-center gap-1 rounded-xl border-2 border-[var(--wishlist-gold)] bg-white px-3 py-1.5 text-xs font-extrabold text-[var(--wishlist-accent)] shadow-xs transition-colors hover:bg-amber-50 cursor-pointer"
            >
              <span aria-hidden="true">💌</span>
              <span>{theme.reopenLetterLabel}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onPick(picture)}
              className="wishlist-cta inline-flex items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer"
            >
              <span aria-hidden="true">{theme.emoji}</span>
              <span>{theme.pickButtonLabel}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
