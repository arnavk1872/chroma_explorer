import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

interface EmbeddingRequest {
  text?: string
  texts?: string[]
  model?: string
  apiKey?: string
}

export async function POST(
  request: Request
): Promise<NextResponse<{ embedding: number[] } | { embeddings: number[][] } | { error: string }>> {
  try {
    const body: EmbeddingRequest = await request.json()
    const { text, texts, model = "text-embedding-3-small", apiKey } = body

    const inputTexts = texts || (text ? [text] : [])

    if (inputTexts.length === 0 || inputTexts.every((t) => !t || t.trim() === "")) {
      return NextResponse.json(
        { error: "Text or texts array is required" },
        { status: 400 }
      )
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: "OpenAI API key is required" },
        { status: 400 }
      )
    }

    const response = await fetch("https://api.openai.com/v1/embeddings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        input: inputTexts,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      return NextResponse.json(
        { error: errorData.error?.message || `OpenAI API error: ${response.statusText}` },
        { status: response.status }
      )
    }

    const data = await response.json()
    const embeddings = data.data?.map((item: any) => item.embedding) || []

    if (embeddings.length === 0) {
      return NextResponse.json(
        { error: "Invalid response from OpenAI API" },
        { status: 500 }
      )
    }

    if (text && !texts) {
      return NextResponse.json({ embedding: embeddings[0] })
    }

    return NextResponse.json({ embeddings })
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to generate embedding: ${error.message}`
        : "Failed to generate embedding: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

