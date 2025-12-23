import { NextResponse } from "next/server"
import { getChromaURL, getChromaHeaders } from "@/lib/config/chromaConfig"

export const dynamic = "force-dynamic"

interface UpdateItemRequest {
  collectionId?: string
  collectionName?: string
  id: string
  document?: string
  metadata?: Record<string, unknown>
}

export async function PUT(
  request: Request
): Promise<NextResponse<{ success: boolean } | { error: string }>> {
  try {
    const body: UpdateItemRequest & { apiKey?: string } = await request.json()
    const apiKey = body.apiKey
    const identifier = body.collectionName || body.collectionId

    if (!identifier) {
      return NextResponse.json(
        { error: "Collection name or ID is required" },
        { status: 400 }
      )
    }

    if (!body.id) {
      return NextResponse.json(
        { error: "Item ID is required" },
        { status: 400 }
      )
    }

    const baseURL = getChromaURL()
    
    // First get collection info to get the ID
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

    // Update item using collection ID
    // ChromaDB v2 uses upsert for updates
    const updateURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${collectionId}/upsert`
    
    const updateBody: any = {
      ids: [body.id],
    }

    if (body.document !== undefined) {
      updateBody.documents = [body.document]
    }

    if (body.metadata !== undefined) {
      updateBody.metadatas = [body.metadata]
    }

    const updateResponse = await fetch(updateURL, {
      method: "POST",
      headers: getChromaHeaders(apiKey),
      body: JSON.stringify(updateBody),
      cache: "no-store",
    })

    if (!updateResponse.ok) {
      const errorText = await updateResponse.text().catch(() => updateResponse.statusText)
      return NextResponse.json(
        { error: `ChromaDB update error: ${errorText}` },
        { status: updateResponse.status }
      )
    }

    return NextResponse.json({
      success: true,
    })
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to update item: ${error.message}`
        : "Failed to update item: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

