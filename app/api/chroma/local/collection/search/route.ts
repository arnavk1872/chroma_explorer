import { NextResponse } from "next/server"
import { runPythonScript } from "@/lib/utils/pythonBridge"
import type { SearchResponse } from "@/types/chroma"

export const dynamic = "force-dynamic"

export async function POST(
  request: Request
): Promise<NextResponse<SearchResponse | { error: string }>> {
  try {
    const body = await request.json()
    const folderPath = body.folderPath
    const collectionName = body.name || body.id
    let vector = body.vector
    const queryText = body.queryText
    const topK = body.topK || 10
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
          vector = embeddingData.embedding
        }
      } catch (error) {
        console.error("Failed to generate OpenAI embedding:", error)
      }
    }

    if (!vector && !queryText) {
      return NextResponse.json(
        { error: "Either vector or queryText must be provided" },
        { status: 400 }
      )
    }

    const inputData = JSON.stringify({
      vector,
      queryText: vector ? undefined : queryText,
      topK,
    })

    const result = await runPythonScript<SearchResponse>(
      "search_items.py",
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
        ? `Failed to perform search: ${error.message}`
        : "Failed to perform search: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

