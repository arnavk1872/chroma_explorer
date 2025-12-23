import { NextResponse } from "next/server"
import { runPythonScript } from "@/lib/utils/pythonBridge"

export const dynamic = "force-dynamic"

export async function POST(
  request: Request
): Promise<NextResponse<{ status: "connected" | "error"; message?: string }>> {
  try {
    const body = await request.json()
    const folderPath = body.folderPath

    if (!folderPath) {
      return NextResponse.json(
        { status: "error", message: "Folder path is required" },
        { status: 400 }
      )
    }

    // Try to list collections to verify the folder is a valid ChromaDB database
    const result = await runPythonScript<any[]>(
      "read_collections.py",
      [folderPath]
    )

    if (!result.success) {
      let errorMessage = result.error
      if (errorMessage.includes("Folder does not exist")) {
        errorMessage = `${errorMessage}. Please check the path and ensure the folder exists.`
      }
      return NextResponse.json(
        { status: "error", message: errorMessage },
        { status: 500 }
      )
    }

    return NextResponse.json({
      status: "connected",
      message: "Successfully connected to local ChromaDB folder",
    })
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Failed to connect to local folder",
      },
      { status: 500 }
    )
  }
}

