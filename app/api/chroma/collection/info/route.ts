import { NextResponse } from "next/server"
import { getChromaURL, getChromaHeaders } from "@/lib/config/chromaConfig"
import { runPythonScript } from "@/lib/utils/pythonBridge"
import type { ChromaCollectionInfo } from "@/types/chroma"

export const dynamic = "force-dynamic"

interface CollectionInfoRequest {
  id?: string
  name?: string
}

export async function GET(
  request: Request
): Promise<NextResponse<ChromaCollectionInfo | { error: string }>> {
  try {
    const { searchParams } = new URL(request.url)
    const folderPath = searchParams.get("folderPath")
    // ChromaDB v2 requires collection name, not ID
    const identifier = searchParams.get("name") || searchParams.get("id")

    if (!identifier) {
      return NextResponse.json(
        { error: "Collection name is required as query parameter" },
        { status: 400 }
      )
    }

    // If folderPath is provided, use local mode
    if (folderPath) {
      const result = await runPythonScript<ChromaCollectionInfo>(
        "read_collection_info.py",
        [folderPath, identifier]
      )

      if (!result.success) {
        return NextResponse.json(
          { error: result.error },
          { status: 500 }
        )
      }

      return NextResponse.json(result.data)
    }

    const apiKey = searchParams.get("apiKey")
    const baseURL = getChromaURL()
    const collectionURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${encodeURIComponent(identifier)}`
    
    console.log('[COLLECTION INFO] Fetching:', identifier, 'URL:', collectionURL)

    const response = await fetch(collectionURL, {
      method: "GET",
      headers: getChromaHeaders(apiKey),
      cache: "no-store",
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
    const collectionId = data.id

    // Get item count using collection ID
    let itemCount = 0
    if (collectionId) {
      try {
        const countURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${collectionId}/count`
        const countResponse = await fetch(countURL, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        })
        if (countResponse.ok) {
          const countText = await countResponse.text()
          itemCount = parseInt(countText, 10) || 0
        }
      } catch (e) {
        console.log('[COLLECTION INFO] Count fetch failed:', e)
      }
    }

    const info: ChromaCollectionInfo = {
      id: collectionId || identifier,
      name: data.name || identifier,
      metadata: data.metadata || {},
      itemCount,
      embeddingDimension: data.dimension ?? data.configuration_json?.embedding_function?.dimension ?? 0,
    }

    return NextResponse.json(info)
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to fetch collection info: ${error.message}`
        : "Failed to fetch collection info: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

export async function POST(
  request: Request
): Promise<NextResponse<ChromaCollectionInfo | { error: string }>> {
  try {
    const body: CollectionInfoRequest & { apiKey?: string } = await request.json()
    const apiKey = body.apiKey
    // ChromaDB v2 requires collection name, not ID
    const identifier = body.name || body.id

    if (!identifier) {
      return NextResponse.json(
        { error: "Collection ID or name is required in request body" },
        { status: 400 }
      )
    }

    const baseURL = getChromaURL()
    const collectionURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${encodeURIComponent(identifier)}`

    const response = await fetch(collectionURL, {
      method: "GET",
      headers: getChromaHeaders(apiKey),
      cache: "no-store",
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
    const collectionId = data.id

    // Get item count using collection ID
    let itemCount = 0
    if (collectionId) {
      try {
        const countURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${collectionId}/count`
        const countResponse = await fetch(countURL, {
          method: "GET",
          headers: getChromaHeaders(apiKey),
          cache: "no-store",
        })
        if (countResponse.ok) {
          const countText = await countResponse.text()
          itemCount = parseInt(countText, 10) || 0
        }
      } catch (e) {
        console.log('[COLLECTION INFO] Count fetch failed:', e)
      }
    }

    const info: ChromaCollectionInfo = {
      id: collectionId || identifier,
      name: data.name || identifier,
      metadata: data.metadata || {},
      itemCount,
      embeddingDimension: data.dimension ?? data.configuration_json?.embedding_function?.dimension ?? 0,
    }

    return NextResponse.json(info)
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to fetch collection info: ${error.message}`
        : "Failed to fetch collection info: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

