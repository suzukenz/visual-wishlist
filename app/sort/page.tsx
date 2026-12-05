import { getWishlistState } from '@/lib/order-service'
import { WishlistSortClient } from './wishlist-sort-client'

export const dynamic = 'force-dynamic'

/**
 * スマートフォン用並び替え・決定ページ
 */
export default async function SortPage(): Promise<React.JSX.Element> {
  const initialState = await getWishlistState()
  return <WishlistSortClient initialState={initialState} />
}
