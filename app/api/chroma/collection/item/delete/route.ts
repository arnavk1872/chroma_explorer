import { NextResponse } from "next/server"
import { getChromaURL, getChromaHeaders } from "@/lib/config/chromaConfig"

export const dynamic = "force-dynamic"

interface DeleteItemRequest {
  collectionId?: string
  collectionName?: string
  ids: string[]
}

export async function DELETE(
  request: Request
): Promise<NextResponse<{ success: boolean; deleted: number } | { error: string }>> {
  try {
    const body: DeleteItemRequest & { apiKey?: string } = await request.json()
    const apiKey = body.apiKey
    const identifier = body.collectionName || body.collectionId

    if (!identifier) {
      return NextResponse.json(
        { error: "Collection name or ID is required" },
        { status: 400 }
      )
    }

    if (!Array.isArray(body.ids) || body.ids.length === 0) {
      return NextResponse.json(
        { error: "Item IDs array is required and must not be empty" },
        { status: 400 }
      )
    }

    const baseURL = getChromaURL()
    
    // First get collection info to get the ID (needed for delete endpoint)
    const collectionURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${encodeURIComponent(identifier)}`
    const getResponse = await fetch(collectionURL, {
      method: "GET",
      headers: getChromaHeaders(apiKey),
      cache: "no-store",
    })

    if (!getResponse.ok) {
      if (getResponse.status === 404) {
        return NextResponse.json(
          { error: `Collection not found: ${identifier}` },
          { status: 404 }
        )
      }
      const errorText = await getResponse.text().catch(() => getResponse.statusText)
      return NextResponse.json(
        { error: `ChromaDB error: ${errorText}` },
        { status: getResponse.status }
      )
    }

    const collectionData = await getResponse.json()
    const collectionId = collectionData.id

    if (!collectionId) {
      return NextResponse.json(
        { error: "Could not determine collection ID" },
        { status: 500 }
      )
    }

    // Delete items using collection ID
    const deleteURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${collectionId}/delete`
    
    const deleteBody = {
      ids: body.ids,
    }

    const deleteResponse = await fetch(deleteURL, {
      method: "POST",
      headers: getChromaHeaders(apiKey),
      body: JSON.stringify(deleteBody),
      cache: "no-store",
    })

    if (!deleteResponse.ok) {
      const errorText = await deleteResponse.text().catch(() => deleteResponse.statusText)
      return NextResponse.json(
        { error: `ChromaDB delete error: ${errorText}` },
        { status: deleteResponse.status }
      )
    }

    return NextResponse.json({
      success: true,
      deleted: body.ids.length,
    })
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to delete items: ${error.message}`
        : "Failed to delete items: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

