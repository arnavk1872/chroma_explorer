import { NextResponse } from "next/server"
import { getChromaURL } from "@/lib/config/chromaConfig"
import type { ImportExportSummary } from "@/types/chroma"

export const dynamic = "force-dynamic"

interface ImportRequest {
  id?: string
  name?: string
  data: Array<{
    id?: string
    document?: string
    metadata?: Record<string, unknown>
    embedding?: number[]
  }>
}

export async function POST(
  request: Request
): Promise<NextResponse<ImportExportSummary | { error: string }>> {
  try {
    const body: ImportRequest = await request.json()
    const identifier = body.id || body.name

    if (!identifier) {
      return NextResponse.json(
        { error: "Collection ID or name is required" },
        { status: 400 }
      )
    }

    if (!Array.isArray(body.data) || body.data.length === 0) {
      return NextResponse.json(
        { error: "Data array is required and must not be empty" },
        { status: 400 }
      )
    }

    if (body.data.length > 10000) {
      return NextResponse.json(
        { error: "Too many items. Maximum 10000 per import." },
        { status: 400 }
      )
    }

    const baseURL = getChromaURL()
    const collectionURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${encodeURIComponent(identifier)}`
    const addURL = `${collectionURL}/add`

    const batchSize = 100
    const summary: ImportExportSummary = {
      inserted: 0,
      skipped: 0,
      errored: 0,
      errors: [],
    }

    for (let i = 0; i < body.data.length; i += batchSize) {
      const batch = body.data.slice(i, i + batchSize)

      const ids: string[] = []
      const documents: (string | null)[] = []
      const metadatas: (Record<string, unknown> | null)[] = []
      const embeddings: (number[] | null)[] = []

      for (const item of batch) {
        if (!item.id) {
          summary.skipped++
          summary.errors?.push(`Item at index ${i} missing ID`)
          continue
        }

        ids.push(item.id)
        documents.push(item.document || null)
        metadatas.push(item.metadata || null)
        embeddings.push(item.embedding || null)
      }

      if (ids.length === 0) {
        continue
      }

      try {
        const addBody: any = {
          ids,
          documents: documents.every((d) => d !== null) ? documents : undefined,
          metadatas: metadatas.every((m) => m !== null) ? metadatas : undefined,
          embeddings: embeddings.every((e) => e !== null)
            ? embeddings
            : undefined,
        }

        Object.keys(addBody).forEach(
          (key) => addBody[key] === undefined && delete addBody[key]
        )

        const response = await fetch(addURL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(addBody),
        })

        if (!response.ok) {
          const errorText = await response.text().catch(() => response.statusText)
          summary.errored += ids.length
          summary.errors?.push(
            `Batch ${Math.floor(i / batchSize) + 1}: ${errorText}`
          )
          continue
        }

        summary.inserted += ids.length
      } catch (error) {
        summary.errored += ids.length
        summary.errors?.push(
          `Batch ${Math.floor(i / batchSize) + 1}: ${
            error instanceof Error ? error.message : "Unknown error"
          }`
        )
      }
    }

    return NextResponse.json(summary)
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to import data: ${error.message}`
        : "Failed to import data: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

