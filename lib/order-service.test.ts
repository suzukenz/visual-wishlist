import { describe, expect, it } from 'vitest'
import { buildUpdatedOrder, resolveSelectedFilename } from './order-service'
import { formatPictureTitle, getOccasionTheme } from './occasions'
import type { Picture, PictureOrder } from './types'

const samplePictures: Picture[] = [
  {
    filename: 'トミカ.jpg',
    path: '/pictures/トミカ.jpg',
    thumbnailPath: '/pictures/thumbnails/トミカ.jpg',
    order: 0,
  },
  {
    filename: 'プラレール.jpg',
    path: '/pictures/プラレール.jpg',
    thumbnailPath: '/pictures/thumbnails/プラレール.jpg',
    order: 1,
  },
  {
    filename: 'レゴ.png',
    path: '/pictures/レゴ.png',
    thumbnailPath: '/pictures/thumbnails/レゴ.png',
    order: 2,
  },
]

const baseSavedOrder: PictureOrder = {
  version: '1.0.0',
  lastUpdated: '2026-12-01T00:00:00.000Z',
  pictures: samplePictures,
  selectedFilename: 'トミカ.jpg',
  occasion: 'christmas',
}

describe('buildUpdatedOrder', () => {
  it('並び替え時に既存の選択状態とイベント種別を維持する', () => {
    const result = buildUpdatedOrder(samplePictures, baseSavedOrder, {
      filenames: ['レゴ.png', 'トミカ.jpg', 'プラレール.jpg'],
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.order.pictures.map((p) => p.filename)).toEqual([
      'レゴ.png',
      'トミカ.jpg',
      'プラレール.jpg',
    ])
    expect(result.order.selectedFilename).toBe('トミカ.jpg')
    expect(result.order.occasion).toBe('christmas')
  })

  it('selectedFilename のみ更新時に既存の順序とイベント種別を維持する', () => {
    const result = buildUpdatedOrder(samplePictures, baseSavedOrder, {
      selectedFilename: 'プラレール.jpg',
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.order.pictures.map((p) => p.filename)).toEqual([
      'トミカ.jpg',
      'プラレール.jpg',
      'レゴ.png',
    ])
    expect(result.order.selectedFilename).toBe('プラレール.jpg')
    expect(result.order.occasion).toBe('christmas')
  })

  it('selectedFilename に null を渡すと選択解除できる', () => {
    const result = buildUpdatedOrder(samplePictures, baseSavedOrder, {
      selectedFilename: null,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.order.selectedFilename).toBeNull()
  })

  it('occasion のみ更新時に順序と選択状態を維持する', () => {
    const result = buildUpdatedOrder(samplePictures, baseSavedOrder, {
      occasion: 'birthday',
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.order.occasion).toBe('birthday')
    expect(result.order.selectedFilename).toBe('トミカ.jpg')
    expect(result.order.pictures.map((p) => p.filename)).toEqual([
      'トミカ.jpg',
      'プラレール.jpg',
      'レゴ.png',
    ])
  })

  it('存在しないファイル名を selectedFilename に指定するとエラーになる', () => {
    const result = buildUpdatedOrder(samplePictures, baseSavedOrder, {
      selectedFilename: '存在しない.jpg',
    })

    expect(result.ok).toBe(false)
  })

  it('未対応の occasion を指定するとエラーになる', () => {
    const result = buildUpdatedOrder(samplePictures, baseSavedOrder, {
      occasion: 'unknown' as never,
    })

    expect(result.ok).toBe(false)
  })
})

describe('resolveSelectedFilename', () => {
  it('ファイルが削除された場合は null に正規化する', () => {
    expect(resolveSelectedFilename(samplePictures, '削除済み.jpg')).toBeNull()
    expect(resolveSelectedFilename(samplePictures, 'レゴ.png')).toBe('レゴ.png')
  })
})

describe('occasions helpers', () => {
  it('ファイル名から拡張子を除いたタイトルを返す', () => {
    expect(formatPictureTitle('DX角獣サイカク.jpg')).toBe('DX角獣サイカク')
    expect(formatPictureTitle('レゴ.76335.png')).toBe('レゴ.76335')
    expect(formatPictureTitle('拡張子なし')).toBe('拡張子なし')
  })

  it('デフォルトおよび指定のイベントテーマを取得できる', () => {
    expect(getOccasionTheme(undefined).id).toBe('christmas')
    expect(getOccasionTheme('birthday').id).toBe('birthday')
  })
})
