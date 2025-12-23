import { NextResponse } from "next/server"
import { runPythonScript } from "@/lib/utils/pythonBridge"
import type { ChromaCollection } from "@/types/chroma"

export const dynamic = "force-dynamic"

export async function GET(
  request: Request
): Promise<NextResponse<ChromaCollection[] | { error: string }>> {
  try {
    const { searchParams } = new URL(request.url)
    const folderPath = searchParams.get("folderPath")

    if (!folderPath) {
      return NextResponse.json(
        { error: "Folder path is required" },
        { status: 400 }
      )
    }

    const result = await runPythonScript<ChromaCollection[]>(
      "read_collections.py",
      [folderPath]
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
        ? `Failed to list collections: ${error.message}`
        : "Failed to list collections: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

export async function POST(
  request: Request
): Promise<NextResponse<ChromaCollection[] | { error: string }>> {
  try {
    const body = await request.json()
    const folderPath = body.folderPath

    if (!folderPath) {
      return NextResponse.json(
        { error: "Folder path is required" },
        { status: 400 }
      )
    }

    const result = await runPythonScript<ChromaCollection[]>(
      "read_collections.py",
      [folderPath]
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
        ? `Failed to list collections: ${error.message}`
        : "Failed to list collections: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

