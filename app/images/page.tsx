import { getWishlistState } from '@/lib/order-service'
import { WishlistOverviewClient } from './wishlist-overview-client'

export const dynamic = 'force-dynamic'

/**
 * PC用プレゼント一覧表示ページ
 */
export default async function ImagesPage(): Promise<React.JSX.Element> {
  const initialState = await getWishlistState()
  return <WishlistOverviewClient initialState={initialState} />
}
