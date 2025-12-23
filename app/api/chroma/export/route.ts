import { NextResponse } from "next/server"
import { getChromaURL } from "@/lib/config/chromaConfig"

export const dynamic = "force-dynamic"

export async function GET(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url)
    const identifier = searchParams.get("id") || searchParams.get("name")
    const format = searchParams.get("format") || "json"

    if (!identifier) {
      return NextResponse.json(
        { error: "Collection ID or name is required" },
        { status: 400 }
      )
    }

    if (format !== "json" && format !== "csv") {
      return NextResponse.json(
        { error: "Format must be 'json' or 'csv'" },
        { status: 400 }
      )
    }

    const baseURL = getChromaURL()
    const collectionURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${encodeURIComponent(identifier)}`
    
    // First get collection info to get the ID (needed for get endpoint)
    const getInfoResponse = await fetch(collectionURL, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    })

    if (!getInfoResponse.ok) {
      if (getInfoResponse.status === 404) {
        return NextResponse.json(
          { error: `Collection not found: ${identifier}` },
          { status: 404 }
        )
      }
      const errorText = await getInfoResponse.text().catch(() => getInfoResponse.statusText)
      return NextResponse.json(
        { error: `ChromaDB error: ${errorText}` },
        { status: getInfoResponse.status }
      )
    }

    const collectionData = await getInfoResponse.json()
    const collectionId = collectionData.id

    if (!collectionId) {
      return NextResponse.json(
        { error: "Could not determine collection ID" },
        { status: 500 }
      )
    }

    const getURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${collectionId}/get`

    const queryBody = {
      limit: 10000,
      include: ["documents", "metadatas", "embeddings"],
    }

    const response = await fetch(getURL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(queryBody),
    })

    if (!response.ok) {
      if (response.status === 404) {
        return NextResponse.json(
          { error: `Collection not found: ${identifier}` },
          { status: 404 }
        )
      }

      const errorText = await response.text().catch(() => response.statusText)
      return NextResponse.json(
        { error: `ChromaDB error: ${errorText}` },
        { status: response.status }
      )
    }

    const data = await response.json()

    const ids = data.ids || []
    const documents = data.documents || []
    const metadatas = data.metadatas || []
    const embeddings = data.embeddings || []

    if (format === "json") {
      const items = ids.map((id: string, idx: number) => ({
        id,
        document: documents[idx],
        metadata: metadatas[idx],
        embedding: embeddings[idx],
      }))

      return NextResponse.json(items, {
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": `attachment; filename="${identifier}_export.json"`,
        },
      })
    }

    const csvRows: string[] = []
    csvRows.push("id,document,metadata,embedding")

    for (let i = 0; i < ids.length; i++) {
      const id = String(ids[i] || "")
      const doc = String(documents[i] || "").replace(/"/g, '""')
      const meta = JSON.stringify(metadatas[i] || {}).replace(/"/g, '""')
      const emb = embeddings[i]
        ? JSON.stringify(embeddings[i]).replace(/"/g, '""')
        : ""

      csvRows.push(`"${id}","${doc}","${meta}","${emb}"`)
    }

    const csvContent = csvRows.join("\n")

    return new Response(csvContent, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${identifier}_export.csv"`,
      },
    })
  } catch (error) {
    const message =
      error instanceof Error
        ? `Failed to export collection: ${error.message}`
        : "Failed to export collection: Unknown error"

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

