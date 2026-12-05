import { readFile, writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { getAllImagesWithoutOrder } from './image-service'
import { DEFAULT_OCCASION, isOccasionId } from './occasions'
import type { OccasionId, Picture, PictureOrder, UpdateOrderRequest, WishlistState } from './types'

/**
 * 順序データファイルのパス
 */
const ORDER_FILE_PATH = join(process.cwd(), 'data/order.json')

/**
 * 現在のデータフォーマットバージョン
 */
const CURRENT_VERSION = '1.0.0'

/**
 * data/order.jsonから順序情報を読み込む
 *
 * ファイルが存在しない場合は、デフォルトの空の順序を返す
 *
 * @returns PictureOrder
 */
export async function loadOrder(): Promise<PictureOrder> {
  try {
    const data = await readFile(ORDER_FILE_PATH, 'utf-8')
    const order: PictureOrder = JSON.parse(data)

    // バージョンチェック(将来のマイグレーション用)
    if (!order.version) {
      console.warn('⚠️  order.json has no version field. Adding default version.')
      order.version = CURRENT_VERSION
    }

    return {
      ...order,
      selectedFilename: typeof order.selectedFilename === 'string' ? order.selectedFilename : null,
      occasion: isOccasionId(order.occasion) ? order.occasion : DEFAULT_OCCASION,
    }
  } catch {
    // ファイルが存在しない、または不正なJSONの場合はデフォルトを返す
    console.log('No existing order.json found. Creating new order.')
    return {
      version: CURRENT_VERSION,
      lastUpdated: new Date().toISOString(),
      pictures: [],
      selectedFilename: null,
      occasion: DEFAULT_OCCASION,
    }
  }
}

/**
 * data/order.jsonに順序情報を保存
 *
 * @param order - 保存する順序情報
 */
export async function saveOrder(order: PictureOrder): Promise<void> {
  const dataDir = join(process.cwd(), 'data')

  // dataディレクトリが存在しない場合は作成
  await mkdir(dataDir, { recursive: true })

  // lastUpdatedを現在時刻に更新
  const updatedOrder: PictureOrder = {
    ...order,
    selectedFilename: order.selectedFilename ?? null,
    occasion: isOccasionId(order.occasion) ? order.occasion : DEFAULT_OCCASION,
    lastUpdated: new Date().toISOString(),
    version: CURRENT_VERSION,
  }

  await writeFile(ORDER_FILE_PATH, JSON.stringify(updatedOrder, null, 2), 'utf-8')
}

/**
 * 画像リストと順序データをマージ
 *
 * - 新規画像: デフォルト順序(末尾)に追加
 * - 削除画像: 順序データから除外
 * - 既存画像: 順序を維持
 *
 * @param currentPictures - ファイルシステムから取得した現在の画像リスト
 * @param savedOrder - 保存されている順序データ
 * @returns マージされた画像リスト(順序適用済み)
 */
export function mergeImagesWithOrder(
  currentPictures: Picture[],
  savedOrder: PictureOrder
): Picture[] {
  // ファイル名をキーとしたマップを作成
  const currentPicturesMap = new Map(currentPictures.map((pic) => [pic.filename, pic]))

  // 保存されている順序から、現在存在する画像のみを抽出
  const existingPictures: Picture[] = []
  for (const savedPic of savedOrder.pictures) {
    const currentPic = currentPicturesMap.get(savedPic.filename)
    if (currentPic) {
      // 順序を保持しつつ、メタデータは最新のものを使用
      existingPictures.push({
        ...currentPic,
        order: savedPic.order,
      })
      currentPicturesMap.delete(savedPic.filename)
    }
  }

  // 新規画像を末尾に追加
  const newPictures = Array.from(currentPicturesMap.values())
  const maxOrder =
    existingPictures.length > 0 ? Math.max(...existingPictures.map((p) => p.order)) : -1
  const newPicturesWithOrder = newPictures.map((pic, index) => ({
    ...pic,
    order: maxOrder + 1 + index,
  }))

  // 既存画像と新規画像を結合
  const mergedPictures = [...existingPictures, ...newPicturesWithOrder]

  // order値で昇順ソート
  mergedPictures.sort((a, b) => a.order - b.order)

  return mergedPictures
}

/**
 * 選択中のファイル名が現在の画像リストに存在するか検証し、正規化する
 */
export function resolveSelectedFilename(
  pictures: Picture[],
  selectedFilename?: string | null
): string | null {
  if (!selectedFilename) {
    return null
  }
  return pictures.some((picture) => picture.filename === selectedFilename) ? selectedFilename : null
}

/**
 * 画面描画用のウィッシュリスト状態を一括取得する（サーバーサイド用）
 */
export async function getWishlistState(): Promise<WishlistState> {
  const [currentPictures, savedOrder] = await Promise.all([
    getAllImagesWithoutOrder(),
    loadOrder(),
  ])

  const pictures = mergeImagesWithOrder(currentPictures, savedOrder)
  const selectedFilename = resolveSelectedFilename(pictures, savedOrder.selectedFilename)
  const occasion: OccasionId = isOccasionId(savedOrder.occasion)
    ? savedOrder.occasion
    : DEFAULT_OCCASION

  return {
    pictures,
    selectedFilename,
    occasion,
    lastUpdated: savedOrder.lastUpdated,
  }
}

export type OrderUpdateResult =
  | { ok: true; order: PictureOrder }
  | { ok: false; error: string; message: string }

/**
 * 更新リクエストを検証し、保存用の新しいPictureOrderを構築する
 */
export function buildUpdatedOrder(
  currentPictures: Picture[],
  savedOrder: PictureOrder,
  update: UpdateOrderRequest
): OrderUpdateResult {
  const currentPicturesMap = new Map(currentPictures.map((picture) => [picture.filename, picture]))

  let updatedPictures: Picture[]
  if (update.filenames !== undefined) {
    if (!Array.isArray(update.filenames)) {
      return {
        ok: false,
        error: 'Invalid request',
        message: 'filenames must be an array',
      }
    }

    const invalidFilenames = update.filenames.filter(
      (filename) => !currentPicturesMap.has(filename)
    )
    if (invalidFilenames.length > 0) {
      return {
        ok: false,
        error: 'Invalid filenames',
        message: `One or more filenames do not exist: ${invalidFilenames.join(', ')}`,
      }
    }

    updatedPictures = update.filenames.map((filename, index) => ({
      ...currentPicturesMap.get(filename)!,
      order: index,
    }))
  } else {
    updatedPictures = mergeImagesWithOrder(currentPictures, savedOrder).map((picture, index) => ({
      ...picture,
      order: index,
    }))
  }

  let nextSelectedFilename: string | null
  if (update.selectedFilename !== undefined) {
    if (update.selectedFilename !== null) {
      if (
        typeof update.selectedFilename !== 'string' ||
        !currentPicturesMap.has(update.selectedFilename)
      ) {
        return {
          ok: false,
          error: 'Invalid selectedFilename',
          message: `selectedFilename does not exist: ${String(update.selectedFilename)}`,
        }
      }
      nextSelectedFilename = update.selectedFilename
    } else {
      nextSelectedFilename = null
    }
  } else {
    nextSelectedFilename = resolveSelectedFilename(updatedPictures, savedOrder.selectedFilename)
  }

  let nextOccasion: OccasionId
  if (update.occasion !== undefined) {
    if (!isOccasionId(update.occasion)) {
      return {
        ok: false,
        error: 'Invalid occasion',
        message: `Unsupported occasion: ${String(update.occasion)}`,
      }
    }
    nextOccasion = update.occasion
  } else {
    nextOccasion = isOccasionId(savedOrder.occasion) ? savedOrder.occasion : DEFAULT_OCCASION
  }

  return {
    ok: true,
    order: {
      version: CURRENT_VERSION,
      lastUpdated: new Date().toISOString(),
      pictures: updatedPictures,
      selectedFilename: nextSelectedFilename,
      occasion: nextOccasion,
    },
  }
}
