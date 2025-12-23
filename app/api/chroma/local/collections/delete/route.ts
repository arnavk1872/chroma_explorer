import { NextResponse } from "next/server"
import { runPythonScript } from "@/lib/utils/pythonBridge"

export const dynamic = "force-dynamic"

export async function DELETE(
  request: Request
): Promise<NextResponse<{ success: boolean; message: string } | { error: string }>> {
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

    const result = await runPythonScript<{ success: boolean; message: string }>(
      "delete_collection.py",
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
        ? `Failed to delete collection: ${error.message}`
        : "Failed to delete collection: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

