import { NextResponse } from "next/server"
import { runPythonScript } from "@/lib/utils/pythonBridge"

export const dynamic = "force-dynamic"

export async function PUT(
  request: Request
): Promise<NextResponse<{ success: boolean } | { error: string }>> {
  try {
    const body = await request.json()
    const folderPath = body.folderPath
    const collectionName = body.collectionName || body.collectionId
    const id = body.id
    const document = body.document
    const metadata = body.metadata
    const openaiApiKey = body.openaiApiKey
    const embeddingModel = body.embeddingModel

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

    if (!id) {
      return NextResponse.json(
        { error: "Item ID is required" },
        { status: 400 }
      )
    }

    let embedding: number[] | undefined

    if (document !== undefined) {
      if (!openaiApiKey || !embeddingModel) {
        return NextResponse.json(
          { error: "OpenAI API key and embedding model are required when updating the document" },
          { status: 400 }
        )
      }

      const host = request.headers.get("host") || "localhost:3000"
      const protocol =
        request.headers.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https")

      const embeddingResponse = await fetch(`${protocol}://${host}/api/openai/embeddings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: document,
          model: embeddingModel,
          apiKey: openaiApiKey,
        }),
      })

      if (!embeddingResponse.ok) {
        const error = await embeddingResponse.json().catch(() => ({}))
        return NextResponse.json(
          { error: error.error || "Failed to generate embedding for updated document" },
          { status: embeddingResponse.status }
        )
      }

      const embeddingData = await embeddingResponse.json()
      embedding = embeddingData.embedding || embeddingData.embeddings?.[0]

      if (!embedding) {
        return NextResponse.json(
          { error: "Failed to generate embedding for updated document" },
          { status: 500 }
        )
      }
    }

    const inputData = JSON.stringify({
      id,
      document,
      metadata,
      embedding,
    })

    const result = await runPythonScript<{ success: boolean }>(
      "update_items.py",
      [folderPath, collectionName],
      inputData
    )

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      )
    }

    return NextResponse.json(result.data)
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

