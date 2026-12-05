'use client'

import { useEffect, useId, useRef } from 'react'
import Image from 'next/image'
import { bindModalDialogDismiss, closeDialogWithFallback } from '@/lib/dialog-utils'
import { formatPictureTitle, getOccasionTheme } from '@/lib/occasions'
import type { OccasionId, Picture } from '@/lib/types'

interface PicturePreviewDialogProps {
  picture: Picture | null
  occasion: OccasionId
  isSelected?: boolean
  onClose: () => void
  onPick?: (picture: Picture) => void
  onOpenLetter?: () => void
}

/**
 * おもちゃ画像を大きく表示するライトボックスモーダル
 */
export function PicturePreviewDialog({
  picture,
  occasion,
  isSelected = false,
  onClose,
  onPick,
  onOpenLetter,
}: PicturePreviewDialogProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const theme = getOccasionTheme(occasion)
  const open = picture !== null

  // ネイティブ <dialog> の開閉状態を picture の有無と同期する
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      dialog.removeAttribute('data-closing')
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      void closeDialogWithFallback(dialog)
    }
  }, [open])

  // ネイティブ <dialog> の閉じるイベントとライトディスミスを購読する
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    return bindModalDialogDismiss(dialog, onClose)
  }, [onClose])

  const handleCloseClick = (): void => {
    const dialog = dialogRef.current
    if (dialog) {
      void closeDialogWithFallback(dialog)
    }
  }

  const handlePickFromPreview = (): void => {
    if (!picture || !onPick) return
    const dialog = dialogRef.current
    if (dialog?.open) {
      dialog.close()
    }
    onPick(picture)
  }

  const handleOpenLetterFromPreview = (): void => {
    if (!onOpenLetter) return
    const dialog = dialogRef.current
    if (dialog?.open) {
      dialog.close()
    }
    onOpenLetter()
  }

  const title = picture ? formatPictureTitle(picture.filename) : ''

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="wish-dialog wish-dialog-wide"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {picture ? (
        <div
          data-occasion={occasion}
          className="overflow-hidden rounded-3xl border-2 border-amber-300 bg-white shadow-2xl"
        >
          {/* ヘッダー: 商品名と閉じるボタン */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <h1 id={titleId} className="text-base font-extrabold text-slate-900 leading-snug line-clamp-2">
              {title}
            </h1>
            <button
              type="button"
              aria-label="とじる"
              onClick={handleCloseClick}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.4}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* 大きく表示されるオリジナル画像 */}
          <div className="relative h-[58dvh] max-h-[520px] min-h-[260px] w-full bg-slate-50">
            <Image
              src={picture.path}
              alt={title}
              fill
              className="object-contain p-3"
              sizes="(max-width: 768px) 94vw, 680px"
            />
          </div>

          {/* フッターアクション */}
          <div className="flex items-center gap-2.5 border-t border-slate-100 bg-[var(--wishlist-letter-bg)] px-4 py-3">
            {onPick && !isSelected ? (
              <button
                type="button"
                onClick={handlePickFromPreview}
                className="wishlist-cta flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3 text-sm font-extrabold text-white cursor-pointer"
              >
                <span aria-hidden="true">{theme.emoji}</span>
                <span>{theme.pickButtonLabel}</span>
              </button>
            ) : null}

            {onOpenLetter && isSelected ? (
              <button
                type="button"
                onClick={handleOpenLetterFromPreview}
                className="wishlist-cta flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3 text-sm font-extrabold text-white cursor-pointer"
              >
                <span aria-hidden="true">💌</span>
                <span>{theme.reopenLetterLabel}</span>
              </button>
            ) : null}

            <button
              type="button"
              autoFocus
              onClick={handleCloseClick}
              className={`rounded-2xl border-2 border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer ${
                !onPick && !onOpenLetter ? 'flex-1' : 'shrink-0'
              }`}
            >
              とじる
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  )
}
