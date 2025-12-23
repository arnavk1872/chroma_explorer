import { NextResponse } from "next/server"
import { getChromaURL, getChromaHeaders } from "@/lib/config/chromaConfig"
import type { EmbeddingData } from "@/types/chroma"

export const dynamic = "force-dynamic"

interface FetchEmbeddingsRequest {
  id?: string
  name?: string
  itemIds?: string[]
  limit?: number
  metadata?: Record<string, unknown>
}

export async function POST(
  request: Request
): Promise<NextResponse<EmbeddingData[] | { error: string }>> {
  try {
    const body: FetchEmbeddingsRequest & { apiKey?: string } = await request.json()
    const apiKey = body.apiKey
    const identifier = body.id || body.name
    const limit = Math.min(body.limit || 1000, 5000)

    if (!identifier) {
      return NextResponse.json(
        { error: "Collection ID or name is required" },
        { status: 400 }
      )
    }

    const baseURL = getChromaURL()
    
    // First get collection info to get the UUID
    const collectionInfoURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${encodeURIComponent(identifier)}`
    const getResponse = await fetch(collectionInfoURL, {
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

    let queryBody: any = {
      query_texts: [],
      n_results: limit,
      include: ["documents", "metadatas", "embeddings"],
    }

    if (body.itemIds && body.itemIds.length > 0) {
      queryBody.ids = body.itemIds
    }

    if (body.metadata) {
      queryBody.where = body.metadata
    }

    const queryURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${collectionId}/get`

    const response = await fetch(queryURL, {
      method: "POST",
      headers: getChromaHeaders(apiKey),
      body: JSON.stringify(queryBody),
    })

    if (!response.ok) {
      if (response.status === 404) {
        return NextResponse.json(
          { error: `Collection not found: ${identifier}` },
          { status: 404 }
        )
      }

      const errorText = await response.text().catch(() => response.statusText)
      return NextResponse.json(
        { error: `ChromaDB error: ${errorText}` },
        { status: response.status }
      )
    }

    const data = await response.json()

    const embeddings: EmbeddingData[] = []
    const ids = data.ids || []
    const documents = data.documents || []
    const metadatas = data.metadatas || []
    const embeddingArrays = data.embeddings || []

    for (let i = 0; i < ids.length; i++) {
      const doc = documents[i]
      embeddings.push({
        id: ids[i],
        metadata: metadatas[i],
        documentPreview:
          doc && typeof doc === "string" ? doc.substring(0, 200) : undefined,
        embedding: embeddingArrays[i] || [],
      })
    }

    return NextResponse.json(embeddings)
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to fetch embeddings: ${error.message}`
        : "Failed to fetch embeddings: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

