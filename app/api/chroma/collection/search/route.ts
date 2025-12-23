import { NextResponse } from "next/server"
import { getChromaURL, getChromaHeaders } from "@/lib/config/chromaConfig"
import type { SearchResponse, SearchResult } from "@/types/chroma"

export const dynamic = "force-dynamic"

interface VectorSearchRequest {
  id?: string
  name?: string
  vector?: number[]
  queryText?: string
  topK?: number
  openaiApiKey?: string
  embeddingModel?: string
}

export async function POST(
  request: Request
): Promise<NextResponse<SearchResponse | { error: string }>> {
  try {
    const body: VectorSearchRequest & { apiKey?: string } = await request.json()
    const apiKey = body.apiKey
    const identifier = body.id || body.name
    const vector = body.vector
    const queryText = body.queryText
    const openaiApiKey = body.openaiApiKey
    const embeddingModel = body.embeddingModel
    const topK = body.topK || 10

    if (!identifier) {
      return NextResponse.json(
        { error: "Collection ID or name is required" },
        { status: 400 }
      )
    }

    if (!vector && !queryText) {
      return NextResponse.json(
        { error: "Either vector or queryText must be provided" },
        { status: 400 }
      )
    }

    if (vector && (!Array.isArray(vector) || vector.length === 0)) {
      return NextResponse.json(
        { error: "Vector must be a non-empty array of numbers" },
        { status: 400 }
      )
    }

    if (topK < 1 || topK > 100) {
      return NextResponse.json(
        { error: "topK must be between 1 and 100" },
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

    const queryURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${collectionId}/query`

    let finalVector = vector

    if (queryText && !vector && openaiApiKey && embeddingModel) {
      try {
        const host = request.headers.get("host") || "localhost:3000"
        const protocol = request.headers.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https")
        const embeddingResponse = await fetch(`${protocol}://${host}/api/openai/embeddings`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: queryText,
            model: embeddingModel,
            apiKey: openaiApiKey,
          }),
        })

        if (embeddingResponse.ok) {
          const embeddingData = await embeddingResponse.json()
          finalVector = embeddingData.embedding
        }
      } catch (error) {
        console.error("Failed to generate OpenAI embedding:", error)
      }
    }

    const queryBody: any = {
      n_results: topK,
      include: ["documents", "metadatas", "distances"],
    }

    if (finalVector) {
      queryBody.query_embeddings = [finalVector]
    } else if (queryText) {
      queryBody.query_texts = [queryText]
    }

    const response = await fetch(queryURL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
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
        { error: `ChromaDB search error: ${errorText}` },
        { status: response.status }
      )
    }

    const data = await response.json()

    const results: SearchResult[] = []
    const ids = data.ids?.[0] || []
    const documents = data.documents?.[0] || []
    const metadatas = data.metadatas?.[0] || []
    const distances = data.distances?.[0] || []

    for (let i = 0; i < ids.length; i++) {
      results.push({
        id: ids[i],
        document: documents[i],
        metadata: metadatas[i],
        distance: distances[i],
        score: distances[i] !== undefined ? 1 / (1 + distances[i]) : undefined,
      })
    }

    const searchResponse: SearchResponse = {
      results,
      queryVector: finalVector || vector,
      queryText: queryText,
    }

    return NextResponse.json(searchResponse)
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to perform search: ${error.message}`
        : "Failed to perform search: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

