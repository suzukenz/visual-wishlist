'use client'

import { useEffect, useId, useRef } from 'react'
import Image from 'next/image'
import { formatPictureTitle, getOccasionTheme } from '@/lib/occasions'
import type { OccasionId, Picture } from '@/lib/types'

interface WishLetterDialogProps {
  open: boolean
  playKey: number
  picture: Picture | null
  occasion: OccasionId
  onClose: () => void
}

interface ConfettiSpec {
  left: string
  top: string
  dx: string
  dy: string
  rot: string
  delay: string
  size: number
  shape: 'rect' | 'circle'
}

const CONFETTI_SPECS: readonly ConfettiSpec[] = [
  { left: '8%', top: '8%', dx: '-14px', dy: '190px', rot: '260deg', delay: '0.02s', size: 10, shape: 'rect' },
  { left: '16%', top: '4%', dx: '18px', dy: '220px', rot: '-300deg', delay: '0.12s', size: 8, shape: 'circle' },
  { left: '24%', top: '10%', dx: '-10px', dy: '205px', rot: '210deg', delay: '0.06s', size: 11, shape: 'rect' },
  { left: '34%', top: '5%', dx: '22px', dy: '235px', rot: '340deg', delay: '0.16s', size: 9, shape: 'circle' },
  { left: '44%', top: '3%', dx: '-16px', dy: '215px', rot: '-250deg', delay: '0.04s', size: 10, shape: 'rect' },
  { left: '54%', top: '6%', dx: '12px', dy: '240px', rot: '290deg', delay: '0.1s', size: 8, shape: 'circle' },
  { left: '64%', top: '4%', dx: '-20px', dy: '210px', rot: '-320deg', delay: '0.18s', size: 11, shape: 'rect' },
  { left: '74%', top: '8%', dx: '16px', dy: '225px', rot: '240deg', delay: '0.08s', size: 9, shape: 'circle' },
  { left: '84%', top: '5%', dx: '-12px', dy: '195px', rot: '-260deg', delay: '0.14s', size: 10, shape: 'rect' },
  { left: '92%', top: '10%', dx: '14px', dy: '185px', rot: '310deg', delay: '0.05s', size: 8, shape: 'circle' },
  { left: '20%', top: '16%', dx: '24px', dy: '180px', rot: '190deg', delay: '0.22s', size: 9, shape: 'rect' },
  { left: '78%', top: '16%', dx: '-24px', dy: '180px', rot: '-190deg', delay: '0.2s', size: 9, shape: 'rect' },
]

let cachedDisplayTransitionSupport: boolean | undefined

function canTransitionDisplay(): boolean {
  if (cachedDisplayTransitionSupport !== undefined) {
    return cachedDisplayTransitionSupport
  }
  if (typeof window === 'undefined' || !window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false
  }
  const probe = document.createElement('div')
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;'
  document.body.appendChild(probe)
  void getComputedStyle(probe).display
  probe.style.display = 'none'
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === 'block'
  probe.remove()
  return cachedDisplayTransitionSupport
}

function supportsTopLayerExit(): boolean {
  return typeof window !== 'undefined' && Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay()
}

async function closeDialogWithFallback(dialog: HTMLDialogElement): Promise<void> {
  if (!dialog.open) {
    return
  }

  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '')
    const animations = dialog.getAnimations({ subtree: true })
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((animation) => animation.finished)),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ])
    }
    if (!dialog.hasAttribute('data-closing')) {
      return
    }
    dialog.removeAttribute('data-closing')
  }

  if (dialog.open) {
    dialog.close()
  }
}

/**
 * 「サンタさんへのおてがみ / おたんじょうびカード」決定演出モーダル
 *
 * ネイティブ <dialog> の showModal() + closedby="any" を使用し、
 * 非対応ブラウザ向けのライトディスミス・終了アニメーションフォールバックを備えます。
 */
export function WishLetterDialog({
  open,
  playKey,
  picture,
  occasion,
  onClose,
}: WishLetterDialogProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const theme = getOccasionTheme(occasion)

  // ネイティブ <dialog> の開閉状態を props.open と同期する
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && picture) {
      dialog.removeAttribute('data-closing')
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (!open && dialog.open) {
      void closeDialogWithFallback(dialog)
    }
  }, [open, picture])

  // ネイティブ <dialog> の close/cancel イベントおよび Safari 向けライトディスミスを購読する
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = (): void => {
      dialog.returnValue = ''
      dialog.removeAttribute('data-closing')
      onClose()
    }

    const handleCancel = (event: Event): void => {
      if (!supportsTopLayerExit()) {
        event.preventDefault()
        void closeDialogWithFallback(dialog)
      }
    }

    dialog.addEventListener('close', handleClose)
    dialog.addEventListener('cancel', handleCancel)

    let cleanupLightDismiss: (() => void) | undefined
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (event: PointerEvent): boolean => {
        const rect = dialog.getBoundingClientRect()
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
      }

      let pressedOutside = false
      const handlePointerDown = (event: PointerEvent): void => {
        pressedOutside = isOutside(event)
      }
      const handlePointerUp = (event: PointerEvent): void => {
        if (pressedOutside && isOutside(event)) {
          void closeDialogWithFallback(dialog)
        }
        pressedOutside = false
      }

      dialog.addEventListener('pointerdown', handlePointerDown)
      dialog.addEventListener('pointerup', handlePointerUp)
      cleanupLightDismiss = () => {
        dialog.removeEventListener('pointerdown', handlePointerDown)
        dialog.removeEventListener('pointerup', handlePointerUp)
      }
    }

    return () => {
      dialog.removeEventListener('close', handleClose)
      dialog.removeEventListener('cancel', handleCancel)
      cleanupLightDismiss?.()
    }
  }, [onClose])

  const handleCloseClick = (): void => {
    const dialog = dialogRef.current
    if (dialog) {
      void closeDialogWithFallback(dialog)
    }
  }

  const title = picture ? formatPictureTitle(picture.filename) : ''

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="wish-dialog"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {picture ? (
        <div
          key={playKey}
          data-occasion={occasion}
          className="relative overflow-hidden rounded-3xl border-4 border-[var(--wishlist-gold)] bg-[var(--wishlist-letter-bg)] p-5 shadow-2xl"
        >
          {/* 一回限りの紙吹雪レイヤー */}
          <div
            aria-hidden="true"
            className="wish-confetti-layer pointer-events-none absolute inset-0 overflow-hidden z-20"
          >
            {CONFETTI_SPECS.map((spec, index) => {
              const color = theme.confettiColors[index % theme.confettiColors.length]
              return (
                <span
                  key={index}
                  className="wish-confetti-piece absolute block"
                  style={
                    {
                      left: spec.left,
                      top: spec.top,
                      width: `${spec.size}px`,
                      height: spec.shape === 'rect' ? `${spec.size * 0.6}px` : `${spec.size}px`,
                      borderRadius: spec.shape === 'circle' ? '9999px' : '2px',
                      backgroundColor: color,
                      '--confetti-dx': spec.dx,
                      '--confetti-dy': spec.dy,
                      '--confetti-rot': spec.rot,
                      '--confetti-delay': spec.delay,
                    } as React.CSSProperties
                  }
                />
              )
            })}
          </div>

          {/* 封筒・カード上部リボン */}
          <div className="relative z-10 flex items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-amber-300/80">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                {theme.emoji}
              </span>
              <h1
                id={titleId}
                className="text-lg font-extrabold tracking-wide text-slate-900 whitespace-nowrap"
              >
                {theme.letterHeader}
              </h1>
            </div>
            <span
              className="shrink-0 whitespace-nowrap rounded-full bg-[var(--wishlist-gold-soft)] border border-[var(--wishlist-gold)] px-2.5 py-0.5 text-xs font-extrabold text-amber-800"
              aria-hidden="true"
            >
              {theme.badgeEmoji} {theme.letterTag}
            </span>
          </div>

          {/* 選んだプレゼントの写真 */}
          <div className="relative z-10 mt-4">
            <div className="relative w-full aspect-[4/3] overflow-hidden rounded-2xl border-2 border-amber-200 bg-white shadow-inner">
              <Image
                src={picture.thumbnailPath}
                alt={title}
                fill
                className="object-contain p-2"
                sizes="(max-width: 640px) 88vw, 400px"
              />
            </div>

            {/* ポンッと押される決定スタンプ */}
            <div
              aria-label={`${theme.stampTop} ${theme.stampBottom}`}
              className="wish-stamp wish-stamp-pop pointer-events-none absolute -bottom-3 -right-2 z-20 flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-[var(--wishlist-stamp)] bg-white/95 text-[var(--wishlist-stamp)] shadow-lg"
            >
              <div className="flex h-[82px] w-[82px] flex-col items-center justify-center rounded-full border-2 border-dashed border-[var(--wishlist-stamp)] text-center leading-tight">
                <span className="text-[11px] font-extrabold">{theme.stampTop}</span>
                <span className="text-xs font-black">{theme.stampBottom}</span>
              </div>
            </div>
          </div>

          {/* メッセージと商品名 */}
          <div className="relative z-10 mt-5 rounded-2xl bg-[var(--wishlist-gold-soft)] px-4 py-3 text-center border border-amber-200">
            <p className="text-base font-extrabold text-slate-900 leading-snug">{title}</p>
            <p className="mt-1 text-lg font-black text-[var(--wishlist-accent)]">
              「{theme.letterMessage}」
            </p>
          </div>

          {/* 閉じるボタン */}
          <div className="relative z-10 mt-5">
            <button
              type="button"
              autoFocus
              onClick={handleCloseClick}
              className="wishlist-cta w-full rounded-2xl py-3.5 text-base font-extrabold text-white cursor-pointer"
            >
              {theme.dialogCloseLabel}
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  )
}
