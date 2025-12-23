import { NextResponse } from "next/server"
import { getChromaURL, getChromaHeaders } from "@/lib/config/chromaConfig"

export const dynamic = "force-dynamic"

interface StatusResponse {
  ok: boolean
  message: string
  raw?: unknown
}

export async function GET(request: Request): Promise<NextResponse<StatusResponse>> {
  try {
    const { searchParams } = new URL(request.url)
    const apiKey = searchParams.get("apiKey")
    const baseURL = getChromaURL()
    const statusURL = `${baseURL}/api/v2/heartbeat`

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000)

    try {
      const response = await fetch(statusURL, {
        method: "GET",
        signal: controller.signal,
        headers: getChromaHeaders(apiKey),
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        return NextResponse.json(
          {
            ok: false,
            message: `ChromaDB server returned ${response.status}: ${response.statusText}`,
            raw: { status: response.status, statusText: response.statusText },
          },
          { status: 503 }
        )
      }

      const data = await response.json().catch(() => ({}))
      
      return NextResponse.json({
        ok: true,
        message: "ChromaDB server is reachable",
        raw: data,
      })
    } catch (error) {
      clearTimeout(timeoutId)

      if (error instanceof Error && error.name === "AbortError") {
        return NextResponse.json(
          {
            ok: false,
            message: "Connection to ChromaDB server timed out after 5 seconds",
            raw: { error: "timeout" },
          },
          { status: 503 }
        )
      }

      throw error
    }
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to connect to ChromaDB: ${error.message}`
        : "Failed to connect to ChromaDB: Unknown error"

    return NextResponse.json(
      {
        ok: false,
        message,
        raw: error instanceof Error ? { error: error.message } : { error: "unknown" },
      },
      { status: 503 }
    )
  }
}

