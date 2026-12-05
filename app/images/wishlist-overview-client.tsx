'use client'

import { useCallback, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { OccasionSwitcher } from '@/app/components/occasion-switcher'
import { PicturePreviewDialog } from '@/app/components/picture-preview-dialog'
import { WishLetterDialog } from '@/app/components/wish-letter-dialog'
import { formatPictureTitle, getOccasionTheme } from '@/lib/occasions'
import type { OccasionId, Picture, WishlistState } from '@/lib/types'

interface WishlistOverviewClientProps {
  initialState: WishlistState
}

function getRankBadge(index: number): { label: string; className: string } {
  if (index === 0) {
    return { label: '👑 1ばん', className: 'bg-amber-400 text-amber-950 border-amber-500/60' }
  }
  if (index === 1) {
    return { label: '🥈 2ばん', className: 'bg-slate-200 text-slate-800 border-slate-300' }
  }
  if (index === 2) {
    return { label: '🥉 3ばん', className: 'bg-orange-200 text-orange-950 border-orange-300' }
  }
  return { label: `${index + 1}ばん`, className: 'bg-white/90 text-slate-700 border-slate-200' }
}

/**
 * PC用プレゼント一覧・決定結果ビュー
 */
export function WishlistOverviewClient({
  initialState,
}: WishlistOverviewClientProps): React.JSX.Element {
  const [occasion, setOccasion] = useState<OccasionId>(initialState.occasion)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [playKey, setPlayKey] = useState(0)
  const [previewPicture, setPreviewPicture] = useState<Picture | null>(null)

  const { pictures, selectedFilename } = initialState
  const theme = getOccasionTheme(occasion)
  const selectedPicture =
    selectedFilename !== null
      ? (pictures.find((picture) => picture.filename === selectedFilename) ?? null)
      : null

  const handleOccasionChange = async (nextOccasion: OccasionId): Promise<void> => {
    const previousOccasion = occasion
    setOccasion(nextOccasion)
    setSaving(true)
    setError(null)

    try {
      const response = await fetch('/api/order', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ occasion: nextOccasion }),
      })

      if (!response.ok) {
        throw new Error('イベント設定の保存に失敗しました')
      }
    } catch (err) {
      setOccasion(previousOccasion)
      setError(err instanceof Error ? err.message : 'イベント設定の保存に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  const handleOpenLetter = useCallback((): void => {
    setPlayKey((count) => count + 1)
    setDialogOpen(true)
  }, [])

  const handleCloseDialog = useCallback((): void => {
    setDialogOpen(false)
  }, [])

  const handleClosePreview = useCallback((): void => {
    setPreviewPicture(null)
  }, [])

  const headerClass =
    occasion === 'christmas' ? 'wishlist-header-christmas' : 'wishlist-header-birthday'

  return (
    <div data-occasion={occasion} className="min-h-screen bg-[var(--wishlist-bg)] pb-14">
      <header
        className={`${headerClass} border-b-4 border-[var(--wishlist-header-border)] px-6 py-3.5 text-white shadow-md`}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl leading-none" aria-hidden="true">
              {theme.emoji}
            </span>
            <div>
              <h1 className="text-xl font-black tracking-wide">{theme.pageTitle}</h1>
              <p className="text-xs font-bold text-white/85">{theme.pcHeading}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <OccasionSwitcher
              occasion={occasion}
              onChange={handleOccasionChange}
              disabled={saving}
            />
            <Link
              href="/sort"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1.5 text-xs font-extrabold text-white border border-white/30 transition-colors hover:bg-white/25"
            >
              <span aria-hidden="true">📱</span>
              <span>えらぶ画面をひらく</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pt-5">
        {error ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-800"
          >
            {error}
          </div>
        ) : null}

        {pictures.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white py-16 text-center">
            <p className="text-xl font-bold text-slate-700">画像がありません</p>
            <p className="mt-2 text-sm text-slate-500">
              public/pictures/フォルダに画像を配置してください
            </p>
          </div>
        ) : (
          <>
            {/* 選ばれたプレゼントのハイライト */}
            <section aria-label={theme.pcSelectedHeading} className="mb-6">
              {selectedPicture ? (
                <div className="relative overflow-hidden rounded-2xl border-[3px] border-[var(--wishlist-gold)] bg-[var(--wishlist-letter-bg)] p-4 shadow-md">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center">
                    <button
                      type="button"
                      onClick={() => setPreviewPicture(selectedPicture)}
                      aria-label={`${formatPictureTitle(selectedPicture.filename)}のしゃしんをおおきくみる`}
                      className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border-2 border-amber-200 bg-white shadow-inner md:w-44 md:shrink-0 cursor-pointer"
                    >
                      <Image
                        src={selectedPicture.thumbnailPath}
                        alt={formatPictureTitle(selectedPicture.filename)}
                        fill
                        className="object-contain p-2"
                        sizes="(max-width: 768px) 100vw, 192px"
                      />
                    </button>

                    <div className="flex-1 min-w-0">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--wishlist-accent)] px-3 py-0.5 text-xs font-extrabold text-white">
                        <span aria-hidden="true">{theme.badgeEmoji}</span>
                        <span>{theme.pcSelectedHeading}</span>
                      </span>
                      <h2 className="mt-2 text-xl font-black text-slate-900 leading-snug">
                        {formatPictureTitle(selectedPicture.filename)}
                      </h2>
                      <p className="mt-1 text-sm font-extrabold text-[var(--wishlist-accent)]">
                        「{theme.letterMessage}」
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleOpenLetter}
                          className="wishlist-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white cursor-pointer"
                        >
                          <span aria-hidden="true">💌</span>
                          <span>{theme.reopenLetterLabel}</span>
                        </button>
                        <Link
                          href="/sort"
                          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <span>ならびかえ・へんこうする</span>
                        </Link>
                      </div>
                    </div>

                    <div
                      aria-hidden="true"
                      className="wish-stamp hidden md:flex h-22 w-22 shrink-0 flex-col items-center justify-center rounded-full border-4 border-[var(--wishlist-stamp)] bg-white text-[var(--wishlist-stamp)] shadow-md"
                    >
                      <div className="flex h-[74px] w-[74px] flex-col items-center justify-center rounded-full border-2 border-dashed border-[var(--wishlist-stamp)] text-center leading-tight">
                        <span className="text-[11px] font-extrabold">{theme.stampTop}</span>
                        <span className="text-xs font-black">{theme.stampBottom}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-amber-300 bg-white px-5 py-3.5 sm:flex-row">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl" aria-hidden="true">
                      {theme.badgeEmoji}
                    </span>
                    <p className="text-sm font-bold text-slate-700">{theme.pcEmptySelectedHint}</p>
                  </div>
                  <Link
                    href="/sort"
                    className="wishlist-cta shrink-0 rounded-xl px-4 py-2 text-xs font-extrabold text-white"
                  >
                    スマホ画面でえらぶ
                  </Link>
                </div>
              )}
            </section>

            {/* 候補グリッド */}
            <section aria-label={theme.pcHeading}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-800">{theme.pcHeading}</h2>
                <span className="text-xs font-bold text-slate-500">全 {pictures.length} 件</span>
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {pictures.map((picture, index) => {
                  const isSelected = picture.filename === selectedFilename
                  const title = formatPictureTitle(picture.filename)
                  const rankBadge = getRankBadge(index)

                  return (
                    <article
                      key={picture.filename}
                      className={`overflow-hidden rounded-xl border-2 bg-white transition-shadow ${
                        isSelected
                          ? 'wishlist-card-selected'
                          : 'border-slate-200/80 shadow-xs hover:shadow-md'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewPicture(picture)}
                        aria-label={`${title}のしゃしんをおおきくみる`}
                        className="relative block w-full aspect-[4/3] bg-gradient-to-b from-slate-50 to-white cursor-pointer"
                      >
                        <Image
                          src={picture.thumbnailPath}
                          alt={title}
                          fill
                          className="object-contain p-2"
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                        />
                        <div
                          className={`absolute top-2 right-2 rounded-full border px-2 py-0.5 text-[11px] font-extrabold shadow-xs ${rankBadge.className}`}
                        >
                          {rankBadge.label}
                        </div>
                        {isSelected ? (
                          <div className="absolute bottom-1.5 left-2 inline-flex items-center gap-1 rounded-full bg-[var(--wishlist-accent)] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
                            <span aria-hidden="true">{theme.emoji}</span>
                            <span>{theme.pickedButtonLabel}</span>
                          </div>
                        ) : null}
                      </button>

                      <div
                        className={`border-t px-2.5 py-2 ${
                          isSelected
                            ? 'border-amber-200 bg-[var(--wishlist-gold-soft)]'
                            : 'border-slate-100'
                        }`}
                      >
                        <p className="text-xs font-bold text-slate-900 line-clamp-2" title={title}>
                          {title}
                        </p>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          </>
        )}
      </main>

      <WishLetterDialog
        open={dialogOpen}
        playKey={playKey}
        picture={selectedPicture}
        occasion={occasion}
        onClose={handleCloseDialog}
      />

      <PicturePreviewDialog
        picture={previewPicture}
        occasion={occasion}
        isSelected={previewPicture !== null && previewPicture.filename === selectedFilename}
        onClose={handleClosePreview}
      />
    </div>
  )
}
