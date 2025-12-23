import { NextResponse } from "next/server"
import { getChromaURL, getChromaHeaders } from "@/lib/config/chromaConfig"
import type { PaginatedItemsResponse, ChromaItem } from "@/types/chroma"

export const dynamic = "force-dynamic"

interface ItemsRequest {
  id?: string
  name?: string
  page?: number
  pageSize?: number
  searchText?: string
  metadata?: Record<string, unknown>
  includeEmbeddings?: boolean
}

export async function GET(
  request: Request
): Promise<NextResponse<PaginatedItemsResponse | { error: string }>> {
  try {
    const { searchParams } = new URL(request.url)
    const apiKey = searchParams.get("apiKey")
    const folderPath = searchParams.get("folderPath")
    const identifier = searchParams.get("id") || searchParams.get("name")
    const page = parseInt(searchParams.get("page") || "1", 10)
    const pageSize = parseInt(searchParams.get("pageSize") || "50", 10)
    const includeEmbeddings = searchParams.get("includeEmbeddings") === "true"

    if (!identifier) {
      return NextResponse.json(
        { error: "Collection ID or name is required" },
        { status: 400 }
      )
    }

    // If folderPath is provided, use local mode
    if (folderPath) {
      const { runPythonScript } = await import("@/lib/utils/pythonBridge")
      const inputData = JSON.stringify({
        page,
        pageSize,
        includeEmbeddings,
      })

      const result = await runPythonScript<PaginatedItemsResponse>(
        "read_items.py",
        [folderPath, identifier],
        inputData
      )

      if (!result.success) {
        return NextResponse.json(
          { error: result.error },
          { status: 500 }
        )
      }

      return NextResponse.json(result.data)
    }

    if (page < 1 || pageSize < 1 || pageSize > 1000) {
      return NextResponse.json(
        { error: "Invalid pagination parameters" },
        { status: 400 }
      )
    }

    const baseURL = getChromaURL()
    const collectionURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${encodeURIComponent(identifier)}`

    const getResponse = await fetch(`${collectionURL}`, {
      method: "GET",
      headers: getChromaHeaders(apiKey),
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

    const getURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${collectionId}/get`

    const getBody: any = {
      limit: pageSize,
      offset: (page - 1) * pageSize,
    }

    const includeArray: string[] = ["documents", "metadatas"]
    if (includeEmbeddings) {
      includeArray.push("embeddings")
    }
    getBody.include = includeArray

    const getItemsResponse = await fetch(getURL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(getBody),
    })

    if (!getItemsResponse.ok) {
      const errorText = await getItemsResponse.text().catch(() => getItemsResponse.statusText)
      return NextResponse.json(
        { error: `ChromaDB get error: ${errorText}` },
        { status: getItemsResponse.status }
      )
    }

    const getData = await getItemsResponse.json()

    const items: ChromaItem[] = []
    const ids = getData.ids || []
    const documents = getData.documents || []
    const metadatas = getData.metadatas || []
    const embeddings = getData.embeddings || []

    for (let i = 0; i < ids.length; i++) {
      items.push({
        id: ids[i],
        document: documents[i],
        metadata: metadatas[i],
        embedding: includeEmbeddings && embeddings[i] ? embeddings[i] : undefined,
      })
    }

    // Get total count for pagination
    const countURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${collectionId}/count`
    let totalItems = items.length
    try {
      const countResponse = await fetch(countURL, {
        method: "GET",
        headers: getChromaHeaders(apiKey),
        cache: "no-store",
      })
      if (countResponse.ok) {
        totalItems = parseInt(await countResponse.text(), 10) || items.length
      }
    } catch (e) {
      // Use items.length as fallback
    }
    const totalPages = Math.ceil(totalItems / pageSize)

    const response: PaginatedItemsResponse = {
      items,
      page,
      pageSize,
      totalItems,
      totalPages,
    }

    return NextResponse.json(response)
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to fetch items: ${error.message}`
        : "Failed to fetch items: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

export async function POST(
  request: Request
): Promise<NextResponse<PaginatedItemsResponse | { error: string }>> {
  try {
    const { searchParams } = new URL(request.url)
    const body: ItemsRequest & { apiKey?: string } = await request.json()
    const apiKey = body.apiKey || searchParams.get("apiKey")
    
    // Check query params first, then body
    const identifier = searchParams.get("id") || searchParams.get("name") || body.id || body.name
    const page = parseInt(searchParams.get("page") || String(body.page || 1), 10)
    const pageSize = parseInt(searchParams.get("pageSize") || String(body.pageSize || 50), 10)
    const includeEmbeddings = searchParams.get("includeEmbeddings") === "true" || body.includeEmbeddings || false

    if (!identifier) {
      return NextResponse.json(
        { error: "Collection ID or name is required" },
        { status: 400 }
      )
    }

    if (page < 1 || pageSize < 1 || pageSize > 1000) {
      return NextResponse.json(
        { error: "Invalid pagination parameters" },
        { status: 400 }
      )
    }

    const baseURL = getChromaURL()
    const collectionURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${encodeURIComponent(identifier)}`

    // First get collection info to get the ID (needed for get endpoint)
    const getInfoResponse = await fetch(collectionURL, {
      method: "GET",
      headers: getChromaHeaders(apiKey),
      cache: "no-store",
    })

    if (!getInfoResponse.ok) {
      if (getInfoResponse.status === 404) {
        return NextResponse.json(
          { error: `Collection not found: ${identifier}` },
          { status: 404 }
        )
      }
      const errorText = await getInfoResponse.text().catch(() => getInfoResponse.statusText)
      return NextResponse.json(
        { error: `ChromaDB error: ${errorText}` },
        { status: getInfoResponse.status }
      )
    }

    const collectionData = await getInfoResponse.json()
    const collectionId = collectionData.id

    if (!collectionId) {
      return NextResponse.json(
        { error: "Could not determine collection ID" },
        { status: 500 }
      )
    }

    const getURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${collectionId}/get`

    const getBody: any = {
      limit: pageSize,
      offset: (page - 1) * pageSize,
    }

    const includeArray: string[] = ["documents", "metadatas"]
    if (includeEmbeddings) {
      includeArray.push("embeddings")
    }
    getBody.include = includeArray

    if (body.metadata) {
      getBody.where = body.metadata
    }

    const getItemsResponse = await fetch(getURL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(getBody),
    })

    if (!getItemsResponse.ok) {
      const errorText = await getItemsResponse.text().catch(() => getItemsResponse.statusText)
      return NextResponse.json(
        { error: `ChromaDB get error: ${errorText}` },
        { status: getItemsResponse.status }
      )
    }

    const getData = await getItemsResponse.json()

    const items: ChromaItem[] = []
    const ids = getData.ids || []
    const documents = getData.documents || []
    const metadatas = getData.metadatas || []
    const embeddings = getData.embeddings || []

    for (let i = 0; i < ids.length; i++) {
      items.push({
        id: ids[i],
        document: documents[i],
        metadata: metadatas[i],
        embedding: includeEmbeddings && embeddings[i] ? embeddings[i] : undefined,
      })
    }

    // Get total count for pagination
    const countURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${collectionId}/count`
    let totalItems = items.length
    try {
      const countResponse = await fetch(countURL, {
        method: "GET",
        headers: getChromaHeaders(apiKey),
        cache: "no-store",
      })
      if (countResponse.ok) {
        totalItems = parseInt(await countResponse.text(), 10) || items.length
      }
    } catch (e) {
      // Use items.length as fallback
    }
    const totalPages = Math.ceil(totalItems / pageSize)

    const response: PaginatedItemsResponse = {
      items,
      page,
      pageSize,
      totalItems,
      totalPages,
    }

    return NextResponse.json(response)
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to fetch items: ${error.message}`
        : "Failed to fetch items: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

