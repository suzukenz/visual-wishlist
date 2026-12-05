'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { OccasionSwitcher } from '@/app/components/occasion-switcher'
import { PicturePreviewDialog } from '@/app/components/picture-preview-dialog'
import { WishLetterDialog } from '@/app/components/wish-letter-dialog'
import { formatPictureTitle, getOccasionTheme } from '@/lib/occasions'
import type { OccasionId, Picture, UpdateOrderRequest, WishlistState } from '@/lib/types'
import { SortableItem } from './sortable-item'

interface WishlistSortClientProps {
  initialState: WishlistState
}

/**
 * スマートフォン用プレゼント選択・並び替えクライアントコンポーネント
 */
export function WishlistSortClient({ initialState }: WishlistSortClientProps): React.JSX.Element {
  const [pictures, setPictures] = useState<Picture[]>(initialState.pictures)
  const [selectedFilename, setSelectedFilename] = useState<string | null>(
    initialState.selectedFilename
  )
  const [occasion, setOccasion] = useState<OccasionId>(initialState.occasion)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [celebrationCount, setCelebrationCount] = useState(0)
  const [previewPicture, setPreviewPicture] = useState<Picture | null>(null)

  const theme = getOccasionTheme(occasion)
  const selectedPicture =
    selectedFilename !== null
      ? (pictures.find((picture) => picture.filename === selectedFilename) ?? null)
      : null
  const topPicture = pictures[0] ?? null

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  )

  // 外部システムとの同期: 長押しドラッグ時のブラウザコンテキストメニューを無効化
  useEffect(() => {
    const handleContextMenu = (e: Event): void => {
      e.preventDefault()
    }

    document.addEventListener('contextmenu', handleContextMenu)
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu)
    }
  }, [])

  const persistUpdate = useCallback(async (payload: UpdateOrderRequest): Promise<boolean> => {
    setSaving(true)
    setError(null)
    try {
      const response = await fetch('/api/order', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        throw new Error('保存に失敗しました')
      }
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存に失敗しました')
      return false
    } finally {
      setSaving(false)
    }
  }, [])

  const handleDragEnd = async (event: DragEndEvent): Promise<void> => {
    const { active, over } = event

    if (!over || active.id === over.id) {
      return
    }

    const previousPictures = pictures
    const oldIndex = pictures.findIndex((p) => p.filename === active.id)
    const newIndex = pictures.findIndex((p) => p.filename === over.id)
    if (oldIndex < 0 || newIndex < 0) {
      return
    }

    const nextPictures = arrayMove(pictures, oldIndex, newIndex).map((pic, index) => ({
      ...pic,
      order: index,
    }))
    setPictures(nextPictures)

    const ok = await persistUpdate({
      filenames: nextPictures.map((p) => p.filename),
    })

    if (!ok) {
      setPictures(previousPictures)
    }
  }

  const handlePickWish = async (picture: Picture): Promise<void> => {
    const previousSelected = selectedFilename
    setSelectedFilename(picture.filename)
    setCelebrationCount((count) => count + 1)
    setDialogOpen(true)

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([25, 35, 55])
    }

    const ok = await persistUpdate({
      selectedFilename: picture.filename,
    })

    if (!ok) {
      setSelectedFilename(previousSelected)
    }
  }

  const handleClearSelection = async (): Promise<void> => {
    const previousSelected = selectedFilename
    setSelectedFilename(null)

    const ok = await persistUpdate({
      selectedFilename: null,
    })

    if (!ok) {
      setSelectedFilename(previousSelected)
    }
  }

  const handleOccasionChange = async (nextOccasion: OccasionId): Promise<void> => {
    const previousOccasion = occasion
    setOccasion(nextOccasion)

    const ok = await persistUpdate({
      occasion: nextOccasion,
    })

    if (!ok) {
      setOccasion(previousOccasion)
    }
  }

  const handleOpenLetter = useCallback((): void => {
    setCelebrationCount((count) => count + 1)
    setDialogOpen(true)
  }, [])

  const handleCloseDialog = useCallback((): void => {
    setDialogOpen(false)
  }, [])

  const handleOpenPreview = useCallback((picture: Picture): void => {
    setPreviewPicture(picture)
  }, [])

  const handleClosePreview = useCallback((): void => {
    setPreviewPicture(null)
  }, [])

  const headerClass =
    occasion === 'christmas' ? 'wishlist-header-christmas' : 'wishlist-header-birthday'

  if (pictures.length === 0) {
    return (
      <div data-occasion={occasion} className="min-h-screen bg-[var(--wishlist-bg)]">
        <header className={`${headerClass} border-b-4 border-[var(--wishlist-header-border)] px-4 py-3 text-white`}>
          <div className="mx-auto flex max-w-xl items-center justify-between gap-2">
            <h1 className="text-lg font-extrabold">
              <span aria-hidden="true" className="mr-1.5">
                {theme.emoji}
              </span>
              {theme.pageTitle}
            </h1>
            <OccasionSwitcher occasion={occasion} onChange={handleOccasionChange} />
          </div>
        </header>
        <div className="flex min-h-[70vh] items-center justify-center p-6 text-center">
          <div>
            <p className="text-xl font-bold text-slate-700 mb-2">画像がありません</p>
            <p className="text-sm text-slate-500">public/pictures/フォルダに画像を配置してください</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      data-occasion={occasion}
      className={`min-h-screen bg-[var(--wishlist-bg)] ${selectedPicture ? 'pb-8' : 'pb-20'}`}
    >
      {/* コンパクトなテーマヘッダー */}
      <header
        className={`${headerClass} border-b-[3px] border-[var(--wishlist-header-border)] px-3.5 py-2.5 text-white shadow-sm`}
      >
        <div className="mx-auto max-w-xl">
          <div className="flex items-center gap-1.5">
            <span className="text-xl leading-none shrink-0" aria-hidden="true">
              {theme.emoji}
            </span>
            <h1 className="text-lg font-black tracking-wide">{theme.pageTitle}</h1>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold text-white/90">{theme.subtitle}</p>
            <OccasionSwitcher occasion={occasion} onChange={handleOccasionChange} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-3 pt-2.5">
        {/* エラー・保存中ステータス */}
        {error ? (
          <div
            role="alert"
            className="mb-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-800"
          >
            {error}
          </div>
        ) : null}

        {saving ? (
          <div
            aria-live="polite"
            className="mb-2 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-1.5 text-xs font-bold text-amber-900"
          >
            <span className="inline-block h-3 w-3 rounded-full border-2 border-amber-600 border-t-transparent animate-spin" />
            <span>ほぞんちゅう...</span>
          </div>
        ) : null}

        {/* コンパクトなおねがいステージ */}
        <section aria-label={theme.heroHeading} className="mb-3">
          {selectedPicture ? (
            <div className="rounded-2xl border-2 border-[var(--wishlist-gold)] bg-[var(--wishlist-letter-bg)] p-2.5 shadow-md">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[var(--wishlist-accent)] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                  <span aria-hidden="true">{theme.badgeEmoji}</span>
                  <span>{theme.heroHeading}</span>
                </span>
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  {theme.clearSelectionLabel}
                </button>
              </div>

              <div className="mt-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleOpenPreview(selectedPicture)}
                  aria-label={`${formatPictureTitle(selectedPicture.filename)}のしゃしんをおおきくみる`}
                  className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-amber-200 bg-white cursor-pointer"
                >
                  <Image
                    src={selectedPicture.thumbnailPath}
                    alt={formatPictureTitle(selectedPicture.filename)}
                    fill
                    className="object-contain p-1"
                    sizes="72px"
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-slate-900 leading-snug line-clamp-1">
                    {formatPictureTitle(selectedPicture.filename)}
                  </p>
                  <p className="mt-0.5 text-[10px] font-extrabold text-[var(--wishlist-accent)] whitespace-nowrap">
                    ✨ {theme.stampTop}
                    {theme.stampBottom}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenLetter}
                  className="wishlist-cta shrink-0 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-extrabold text-white cursor-pointer"
                >
                  <span aria-hidden="true" className="mr-1">
                    💌
                  </span>
                  {theme.reopenLetterLabel}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-amber-300 bg-white/90 px-3 py-2 text-center">
              <span aria-hidden="true" className="text-sm">
                {theme.badgeEmoji}
              </span>
              <p className="text-xs font-extrabold text-slate-700">
                {theme.heroEmptyDescription}
              </p>
            </div>
          )}
        </section>

        {/* 並び替えリスト: 横型コンパクトカードで1画面に5〜6件表示 */}
        <section aria-label="プレゼントこうほリスト">
          <div className="mb-1.5 flex items-center justify-between px-1">
            <h2 className="text-[11px] font-extrabold tracking-wide text-slate-600">
              しゃしんを タップで おおきく・うごかして ならびかえ
            </h2>
            <span className="text-[11px] font-bold text-slate-500">{pictures.length}こ</span>
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={pictures.map((p) => p.filename)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2">
                {pictures.map((picture, index) => (
                  <SortableItem
                    key={picture.filename}
                    id={picture.filename}
                    picture={picture}
                    index={index}
                    isSelected={picture.filename === selectedFilename}
                    theme={theme}
                    onPick={handlePickWish}
                    onOpenLetter={handleOpenLetter}
                    onPreview={handleOpenPreview}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          {pictures.length === 1 ? (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-center">
              <p className="text-xs font-bold text-amber-900">
                画像が1枚のみです。そのままボタンでえらべます。
              </p>
            </div>
          ) : null}
        </section>
      </main>

      {/* 未選択時のコンパクトな下部固定CTAバー */}
      {!selectedPicture && topPicture ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-amber-200 bg-white/95 px-3 py-2 shadow-[0_-6px_20px_rgba(15,23,42,0.1)] backdrop-blur-md">
          <div className="mx-auto flex max-w-xl items-center gap-2.5">
            <div className="relative h-10 w-12 shrink-0 overflow-hidden rounded-lg border border-amber-300 bg-slate-50">
              <Image
                src={topPicture.thumbnailPath}
                alt={formatPictureTitle(topPicture.filename)}
                fill
                className="object-contain p-0.5"
                sizes="56px"
              />
            </div>
            <button
              type="button"
              onClick={() => handlePickWish(topPicture)}
              className="wishlist-cta flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-black text-white cursor-pointer"
            >
              <span aria-hidden="true" className="text-base">
                {theme.emoji}
              </span>
              <span className="truncate">{theme.bottomBarCta}</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* 決定演出モーダル */}
      <WishLetterDialog
        open={dialogOpen}
        playKey={celebrationCount}
        picture={selectedPicture}
        occasion={occasion}
        onClose={handleCloseDialog}
      />

      {/* 画像拡大プレビューモーダル */}
      <PicturePreviewDialog
        picture={previewPicture}
        occasion={occasion}
        isSelected={previewPicture !== null && previewPicture.filename === selectedFilename}
        onClose={handleClosePreview}
        onPick={handlePickWish}
        onOpenLetter={handleOpenLetter}
      />
    </div>
  )
}
