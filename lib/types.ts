/**
 * イベント種別（クリスマス / 誕生日）
 */
export type OccasionId = 'christmas' | 'birthday'

/**
 * 画像のエンティティ
 */
export interface Picture {
  /** 画像ファイル名(ユニークID) */
  filename: string

  /** オリジナル画像の相対パス */
  path: string

  /** サムネイル画像の相対パス */
  thumbnailPath: string

  /** 表示順序(0から開始) */
  order: number

  /** 画像のメタデータ(オプション) */
  metadata?: {
    size: number
    mimeType: string
    lastModified: string
  }
}

/**
 * 画像順序管理のエンティティ
 */
export interface PictureOrder {
  /** 順序付けられた画像のリスト */
  pictures: Picture[]

  /** 最終更新日時(ISO 8601形式) */
  lastUpdated: string

  /** データフォーマットバージョン */
  version: string

  /** 「これをお願いする！」で選んだ画像のファイル名 */
  selectedFilename?: string | null

  /** 現在のイベント種別 */
  occasion?: OccasionId
}

/**
 * 画面描画用のウィッシュリスト状態
 */
export interface WishlistState {
  pictures: Picture[]
  selectedFilename: string | null
  occasion: OccasionId
  lastUpdated: string
}

/**
 * API: PUT /api/order のリクエストボディ
 */
export interface UpdateOrderRequest {
  /** ファイル名の配列(新しい順序)。省略時は既存の順序を維持 */
  filenames?: string[]

  /** 選択されたプレゼントのファイル名。nullで解除、undefinedで現状維持 */
  selectedFilename?: string | null

  /** イベント種別。undefinedで現状維持 */
  occasion?: OccasionId
}

/**
 * API: GET /api/images のレスポンス
 */
export type GetImagesResponse = Picture[]

/**
 * API: GET /api/order のレスポンス
 */
export type GetOrderResponse = PictureOrder

/**
 * API: PUT /api/order のレスポンス
 */
export type UpdateOrderResponse = PictureOrder
