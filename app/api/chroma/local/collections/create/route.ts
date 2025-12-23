import { NextResponse } from "next/server"
import { runPythonScript } from "@/lib/utils/pythonBridge"
import type { ChromaCollection } from "@/types/chroma"

export const dynamic = "force-dynamic"

export async function POST(
  request: Request
): Promise<NextResponse<ChromaCollection | { error: string }>> {
  try {
    const body = await request.json()
    const folderPath = body.folderPath
    const name = body.name
    const metadata = body.metadata || {}
    const embeddingDimension = body.embeddingDimension

    if (!folderPath) {
      return NextResponse.json(
        { error: "Folder path is required" },
        { status: 400 }
      )
    }

    if (!name) {
      return NextResponse.json(
        { error: "Collection name is required" },
        { status: 400 }
      )
    }

    const inputData = JSON.stringify({
      name,
      metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
      embeddingDimension,
    })

    const result = await runPythonScript<ChromaCollection>(
      "create_collection.py",
      [folderPath],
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
        ? `Failed to create collection: ${error.message}`
        : "Failed to create collection: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

