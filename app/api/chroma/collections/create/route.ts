import { NextResponse } from "next/server"
import { getChromaURL, getChromaHeaders } from "@/lib/config/chromaConfig"
import type { ChromaCollection } from "@/types/chroma"

export const dynamic = "force-dynamic"

interface CreateCollectionRequest {
  name: string
  metadata?: Record<string, unknown>
  embeddingFunction?: string
}

export async function POST(
  request: Request
): Promise<NextResponse<ChromaCollection | { error: string }>> {
  try {
    const body: CreateCollectionRequest & { apiKey?: string } = await request.json()
    const apiKey = body.apiKey

    if (!body.name || typeof body.name !== "string" || body.name.trim() === "") {
      return NextResponse.json(
        { error: "Collection name is required" },
        { status: 400 }
      )
    }

    const baseURL = getChromaURL()
    const collectionsURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections`

    const requestBody: any = {
      name: body.name,
    }
    
    if (body.metadata && Object.keys(body.metadata).length > 0) {
      requestBody.metadata = body.metadata
    }
    
    if (body.embeddingFunction) {
      requestBody.embedding_function = body.embeddingFunction
    }

    const response = await fetch(collectionsURL, {
      method: "POST",
      headers: getChromaHeaders(apiKey),
      body: JSON.stringify(requestBody),
    })

    if (!response.ok) {
      const errorText = await response.text().catch(() => response.statusText)
      return NextResponse.json(
        { error: `ChromaDB error: ${errorText}` },
        { status: response.status }
      )
    }

    const data = await response.json()

    const collection: ChromaCollection = {
      id: data.id || data.name || body.name,
      name: data.name || body.name,
      metadata: data.metadata || body.metadata || {},
      embeddingDimension: data.dimension || data.configuration_json?.embedding_function?.dimension,
      itemCount: 0,
    }

    return NextResponse.json(collection, { status: 201 })
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to create collection: ${error.message}`
        : "Failed to create collection: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

