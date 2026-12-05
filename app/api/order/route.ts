import { NextRequest, NextResponse } from 'next/server'
import { buildUpdatedOrder, loadOrder, saveOrder } from '@/lib/order-service'
import { getAllImagesWithoutOrder } from '@/lib/image-service'
import type { GetOrderResponse, UpdateOrderRequest, UpdateOrderResponse } from '@/lib/types'

/**
 * GET /api/order
 *
 * 現在の画像順序・選択状態・イベント種別を取得します。
 */
export async function GET(): Promise<
  NextResponse<GetOrderResponse | { error: string; message: string }>
> {
  try {
    const order = await loadOrder()
    return NextResponse.json(order)
  } catch (error) {
    console.error('Failed to get order:', error)
    return NextResponse.json(
      {
        error: 'Failed to read order data',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/order
 *
 * 画像の並び順・選択されたプレゼント・イベント種別を更新し、data/order.jsonに保存します。
 */
export async function PUT(
  request: NextRequest
): Promise<NextResponse<UpdateOrderResponse | { error: string; message: string }>> {
  try {
    const body: UpdateOrderRequest = await request.json()

    if (
      body.filenames === undefined &&
      body.selectedFilename === undefined &&
      body.occasion === undefined
    ) {
      return NextResponse.json(
        {
          error: 'Invalid request',
          message: 'At least one of filenames, selectedFilename, or occasion is required',
        },
        { status: 400 }
      )
    }

    const [currentPictures, savedOrder] = await Promise.all([
      getAllImagesWithoutOrder(),
      loadOrder(),
    ])

    const result = buildUpdatedOrder(currentPictures, savedOrder, body)
    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          message: result.message,
        },
        { status: 400 }
      )
    }

    await saveOrder(result.order)

    return NextResponse.json(result.order)
  } catch (error) {
    console.error('Failed to update order:', error)
    return NextResponse.json(
      {
        error: 'Failed to update order',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
