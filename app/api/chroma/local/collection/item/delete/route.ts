import { NextResponse } from "next/server"
import { runPythonScript } from "@/lib/utils/pythonBridge"

export const dynamic = "force-dynamic"

export async function DELETE(
  request: Request
): Promise<NextResponse<{ success: boolean; deleted: number } | { error: string }>> {
  try {
    const body = await request.json()
    const folderPath = body.folderPath
    const collectionName = body.collectionName || body.collectionId
    const ids = body.ids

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

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: "Item IDs array is required" },
        { status: 400 }
      )
    }

    const inputData = JSON.stringify({ ids })

    const result = await runPythonScript<{ success: boolean; deleted: number }>(
      "delete_items.py",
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
        ? `Failed to delete items: ${error.message}`
        : "Failed to delete items: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

