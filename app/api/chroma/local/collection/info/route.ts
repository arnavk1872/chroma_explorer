import { NextResponse } from "next/server"
import { runPythonScript } from "@/lib/utils/pythonBridge"
import type { ChromaCollectionInfo } from "@/types/chroma"

export const dynamic = "force-dynamic"

export async function GET(
  request: Request
): Promise<NextResponse<ChromaCollectionInfo | { error: string }>> {
  try {
    const { searchParams } = new URL(request.url)
    const folderPath = searchParams.get("folderPath")
    const collectionName = searchParams.get("name") || searchParams.get("id")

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

    const result = await runPythonScript<ChromaCollectionInfo>(
      "read_collection_info.py",
      [folderPath, collectionName]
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
    const body = await request.json()
    const folderPath = body.folderPath
    const collectionName = body.name || body.id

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

    const result = await runPythonScript<ChromaCollectionInfo>(
      "read_collection_info.py",
      [folderPath, collectionName]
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
        ? `Failed to fetch collection info: ${error.message}`
        : "Failed to fetch collection info: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

