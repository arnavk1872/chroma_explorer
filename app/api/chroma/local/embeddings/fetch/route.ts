import { NextResponse } from "next/server"
import { runPythonScript } from "@/lib/utils/pythonBridge"
import type { EmbeddingData } from "@/types/chroma"

export const dynamic = "force-dynamic"

export async function POST(
  request: Request
): Promise<NextResponse<EmbeddingData[] | { error: string }>> {
  try {
    const body = await request.json()
    const folderPath = body.folderPath
    const collectionName = body.name || body.id
    const limit = Math.min(body.limit || 1000, 5000)

    if (!folderPath) {
      return NextResponse.json(
        { error: "Folder path is required" },
        { status: 400 }
      )
    }

    if (!collectionName) {
      return NextResponse.json(
        { error: "Collection name is required" },
        { status: 400 }
      )
    }

    // Use read_items with includeEmbeddings=true
    const inputData = JSON.stringify({
      page: 1,
      pageSize: limit,
      includeEmbeddings: true,
    })

    const result = await runPythonScript<any>(
      "read_items.py",
      [folderPath, collectionName],
      inputData
    )

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      )
    }

    // Transform to EmbeddingData format
    const embeddings: EmbeddingData[] = result.data.items.map((item: any) => ({
      id: item.id,
      metadata: item.metadata || {},
      documentPreview: item.document
        ? item.document.substring(0, 100)
        : undefined,
      embedding: item.embedding || [],
    }))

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

