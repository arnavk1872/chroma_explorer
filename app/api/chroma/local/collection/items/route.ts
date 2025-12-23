import { NextResponse } from "next/server"
import { runPythonScript } from "@/lib/utils/pythonBridge"
import type { PaginatedItemsResponse } from "@/types/chroma"

export const dynamic = "force-dynamic"

export async function POST(
  request: Request
): Promise<NextResponse<PaginatedItemsResponse | { error: string }>> {
  try {
    const body = await request.json()
    const folderPath = body.folderPath
    const collectionName = body.name || body.id
    const page = body.page || 1
    const pageSize = body.pageSize || 50
    const includeEmbeddings = body.includeEmbeddings || false
    const metadata = body.metadata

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

    const inputData = JSON.stringify({
      page,
      pageSize,
      includeEmbeddings,
      metadata,
    })

    const result = await runPythonScript<PaginatedItemsResponse>(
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

    return NextResponse.json(result.data)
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

