import { NextResponse } from "next/server"
import { getChromaURL, getChromaHeaders } from "@/lib/config/chromaConfig"
import { runPythonScript } from "@/lib/utils/pythonBridge"
import type { ImportExportSummary } from "@/types/chroma"

export const dynamic = "force-dynamic"

interface ParsedItem {
  id: string
  document?: string
  metadata?: Record<string, unknown>
}

function parseJSON(content: string): ParsedItem[] {
  const data = JSON.parse(content)
  
  if (!Array.isArray(data)) {
    throw new Error("JSON file must contain an array of objects")
  }

  return data.map((item, index) => {
    if (typeof item !== "object" || item === null) {
      throw new Error(`Item at index ${index} must be an object`)
    }

    const id = item.id || item._id || `item_${Date.now()}_${index}`
    const document = item.document || item.text || item.content || ""
    let metadata = item.metadata || {}

    if (typeof metadata === "string") {
      try {
        metadata = JSON.parse(metadata)
      } catch {
        metadata = { raw: metadata }
      }
    }

    return { id: String(id), document: String(document), metadata }
  })
}

function parseCSV(content: string): ParsedItem[] {
  const lines = content.split("\n").filter((line) => line.trim())
  if (lines.length === 0) {
    throw new Error("CSV file is empty")
  }

  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""))
  const idIndex = headers.findIndex((h) => h.toLowerCase() === "id")
  const documentIndex = headers.findIndex(
    (h) => h.toLowerCase() === "document" || h.toLowerCase() === "text" || h.toLowerCase() === "content"
  )
  const metadataIndex = headers.findIndex((h) => h.toLowerCase() === "metadata")

  if (idIndex === -1 || documentIndex === -1) {
    throw new Error("CSV must have 'id' and 'document' columns")
  }

  const items: ParsedItem[] = []
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map((v) => v.trim().replace(/^"|"$/g, ""))
    
    const id = values[idIndex] || `item_${Date.now()}_${i}`
    const document = values[documentIndex] || ""
    
    let metadata: Record<string, unknown> = {}
    if (metadataIndex !== -1 && values[metadataIndex]) {
      try {
        metadata = JSON.parse(values[metadataIndex])
      } catch {
        metadata = { raw: values[metadataIndex] }
      }
    }

    items.push({ id: String(id), document, metadata })
  }

  return items
}

function parseTXT(content: string): ParsedItem[] {
  const text = content.trim()
  if (!text) return []
  return [
    {
      id: `txt_${Date.now()}`,
      document: text,
    metadata: {},
    },
  ]
}

function chunkDocument(document: string, maxChars = 12000): string[] {
  if (!document || document.length <= maxChars) return [document]
  const chunks: string[] = []
  for (let i = 0; i < document.length; i += maxChars) {
    chunks.push(document.slice(i, i + maxChars))
  }
  return chunks
}

async function generateEmbeddings(
  texts: string[],
  apiKey: string,
  model: string,
  baseURL: string
): Promise<number[][]> {
  const embeddings: number[][] = []
  const batchSize = 100

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize)
    
    const response = await fetch(`${baseURL}/api/openai/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        texts: batch,
        model,
        apiKey,
      }),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || "Failed to generate embeddings")
    }

    const data = await response.json()
    if (Array.isArray(data.embeddings)) {
      embeddings.push(...data.embeddings)
    } else {
      throw new Error("Invalid embedding response format")
    }
  }

  return embeddings
}

export async function POST(
  request: Request
): Promise<NextResponse<ImportExportSummary | { error: string }>> {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File
    const collectionId = formData.get("collectionId") as string
    const openaiApiKey = formData.get("openaiApiKey") as string
    const embeddingModel = formData.get("embeddingModel") as string
    const additionalMetadataStr = formData.get("additionalMetadata") as string | null
    const additionalMetadata = additionalMetadataStr ? JSON.parse(additionalMetadataStr) : null
    
    const { searchParams } = new URL(request.url)
    const folderPath = searchParams.get("folderPath") || formData.get("folderPath") as string | null

    if (!file) {
      return NextResponse.json({ error: "File is required" }, { status: 400 })
    }

    if (!collectionId) {
      return NextResponse.json(
        { error: "Collection ID is required" },
        { status: 400 }
      )
    }

    if (!openaiApiKey || !embeddingModel) {
      return NextResponse.json(
        { error: "OpenAI API key and embedding model are required" },
        { status: 400 }
      )
    }

    const content = await file.text()
    const fileExtension = file.name.split(".").pop()?.toLowerCase()

    let items: ParsedItem[]
    try {
      if (fileExtension === "json") {
        items = parseJSON(content)
      } else if (fileExtension === "csv") {
        items = parseCSV(content)
      } else if (fileExtension === "txt") {
        items = parseTXT(content)
      } else {
        return NextResponse.json(
          { error: "Unsupported file type" },
          { status: 400 }
        )
      }
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? `Failed to parse file: ${error.message}`
              : "Failed to parse file",
        },
        { status: 400 }
      )
    }

    if (items.length === 0) {
      return NextResponse.json(
        { error: "No items found in file" },
        { status: 400 }
      )
    }

    const validItems = items.filter((item) => item.document && item.document.trim())
    
    if (validItems.length === 0) {
      return NextResponse.json(
        { error: "No documents found in file" },
        { status: 400 }
      )
    }

    // Chunk documents to stay within embedding model context limits
    const documents: string[] = []
    const expandedIds: string[] = []
    const expandedMetadatas: Record<string, unknown>[] = []

    for (const item of validItems) {
      const chunks = chunkDocument(item.document!)
      chunks.forEach((chunk, idx) => {
        const chunkId = idx === 0 ? item.id : `${item.id}_part${idx + 1}`
        documents.push(chunk)
        expandedIds.push(chunkId)

        let finalMetadata: Record<string, unknown> = {}

        if (item.metadata && Object.keys(item.metadata).length > 0) {
          finalMetadata = { ...item.metadata }
        }

        if (additionalMetadata) {
          finalMetadata = { ...finalMetadata, ...additionalMetadata }
        }

        if (chunks.length > 1) {
          finalMetadata = {
            ...finalMetadata,
            chunk: idx + 1,
            chunk_total: chunks.length,
          }
        }

        if (Object.keys(finalMetadata).length === 0) {
          finalMetadata = { source: "upload" }
        }

        expandedMetadatas.push(finalMetadata)
      })
    }
    const url = new URL(request.url)
    const baseURL = `${url.protocol}//${url.host}`
    
    const embeddings = await generateEmbeddings(
      documents,
      openaiApiKey,
      embeddingModel,
      baseURL
    )

    if (embeddings.length !== documents.length) {
      return NextResponse.json(
        { error: "Embedding count mismatch" },
        { status: 500 }
      )
    }

    const summary: ImportExportSummary = {
      inserted: 0,
      skipped: items.length - validItems.length,
      errored: 0,
      errors: [],
    }

    if (folderPath) {
      const ids = expandedIds
      const docs = documents
      const metadatas = expandedMetadatas
      const embs = embeddings

      if (ids.length > 0) {
        const inputData = JSON.stringify({
          ids,
          documents: docs,
          metadatas: metadatas,
          embeddings: embs,
        })

        const result = await runPythonScript<{ success: boolean; inserted: number }>(
          "add_items.py",
          [folderPath, collectionId],
          inputData
        )

        if (result.success) {
          summary.inserted = result.data.inserted || ids.length
        } else {
          summary.errored = ids.length
          summary.errors?.push(result.error || "Failed to add items")
        }
      }
    } else {
      const apiKey = formData.get("apiKey") as string | null
      const baseURL_chroma = getChromaURL()
      const collectionURL = `${baseURL_chroma}/api/v2/tenants/default_tenant/databases/default_database/collections/${encodeURIComponent(collectionId)}`
      const addURL = `${collectionURL}/add`

      const batchSize = 100

      for (let i = 0; i < documents.length; i += batchSize) {
        const batchIds = expandedIds.slice(i, i + batchSize)
        const batchDocs = documents.slice(i, i + batchSize)
        const batchMetas = expandedMetadatas.slice(i, i + batchSize)
        const batchEmbs = embeddings.slice(i, i + batchSize)

        if (batchIds.length === 0) continue

        try {
          const addBody: any = {
            ids: batchIds,
            documents: batchDocs,
            metadatas: batchMetas,
            embeddings: batchEmbs,
          }

          const response = await fetch(addURL, {
            method: "POST",
            headers: getChromaHeaders(apiKey),
            body: JSON.stringify(addBody),
          })

          if (!response.ok) {
            const errorText = await response.text().catch(() => response.statusText)
            summary.errored += batchIds.length
            summary.errors?.push(
              `Batch ${Math.floor(i / batchSize) + 1}: ${errorText}`
            )
            continue
          }

          summary.inserted += batchIds.length
        } catch (error) {
          summary.errored += batchIds.length
          summary.errors?.push(
            `Batch ${Math.floor(i / batchSize) + 1}: ${
              error instanceof Error ? error.message : "Unknown error"
            }`
          )
        }
      }
    }

    return NextResponse.json(summary)
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to upload file: ${error.message}`
        : "Failed to upload file: Unknown error"

    return NextResponse.json({ error: message }, { status: 500 })
  }
}

