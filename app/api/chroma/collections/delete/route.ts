import { NextResponse } from "next/server"
import { getChromaURL, getChromaHeaders } from "@/lib/config/chromaConfig"

export const dynamic = "force-dynamic"

interface DeleteCollectionRequest {
  id?: string
  name?: string
}

export async function DELETE(
  request: Request
): Promise<NextResponse<{ success: boolean; message: string } | { error: string }>> {
  try {
    const body: DeleteCollectionRequest = await request.json()
    // ChromaDB v2 requires the collection name, not ID
    const identifier = body.name || body.id

    if (!identifier) {
      return NextResponse.json(
        { error: "Collection name is required" },
        { status: 400 }
      )
    }

    const baseURL = getChromaURL()
    const collectionURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${encodeURIComponent(identifier)}`

    console.log('[DELETE COLLECTION] Deleting:', identifier, 'URL:', collectionURL)

    const response = await fetch(collectionURL, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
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

    return NextResponse.json({
      success: true,
      message: `Collection "${identifier}" deleted successfully`,
    })
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to delete collection: ${error.message}`
        : "Failed to delete collection: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

