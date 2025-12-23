import { NextResponse } from "next/server"
import { reduceTo2D } from "@/lib/math/pca"
import type { ReducedEmbedding } from "@/types/chroma"

export const dynamic = "force-dynamic"

interface ReduceEmbeddingsRequest {
  embeddings: Array<{
    id: string
    embedding: number[]
    metadata?: Record<string, unknown>
  }>
}

export async function POST(
  request: Request
): Promise<NextResponse<ReducedEmbedding[] | { error: string }>> {
  try {
    const body: ReduceEmbeddingsRequest = await request.json()

    if (!Array.isArray(body.embeddings) || body.embeddings.length === 0) {
      return NextResponse.json(
        { error: "Embeddings array is required and must not be empty" },
        { status: 400 }
      )
    }

    if (body.embeddings.length > 10000) {
      return NextResponse.json(
        { error: "Too many embeddings. Maximum 10000 allowed." },
        { status: 400 }
      )
    }

    const embeddingVectors = body.embeddings.map((e) => e.embedding)
    const dim = embeddingVectors[0]?.length

    if (!dim || dim === 0) {
      return NextResponse.json(
        { error: "Invalid embedding dimensions" },
        { status: 400 }
      )
    }

    for (const emb of embeddingVectors) {
      if (!Array.isArray(emb) || emb.length !== dim) {
        return NextResponse.json(
          { error: "All embeddings must have the same dimension" },
          { status: 400 }
        )
      }
    }

    const reduced = reduceTo2D(embeddingVectors)

    const result: ReducedEmbedding[] = body.embeddings.map((emb, idx) => {
      const preview: Record<string, unknown> = {}
      if (emb.metadata) {
        const keys = Object.keys(emb.metadata).slice(0, 3)
        for (const key of keys) {
          preview[key] = emb.metadata[key]
        }
      }

      return {
        id: emb.id,
        x: reduced[idx][0],
        y: reduced[idx][1],
        metadataPreview: Object.keys(preview).length > 0 ? preview : undefined,
      }
    })

    return NextResponse.json(result)
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to reduce embeddings: ${error.message}`
        : "Failed to reduce embeddings: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}


