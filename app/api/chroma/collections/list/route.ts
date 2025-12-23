import { NextResponse } from "next/server"
import { getChromaURL, getChromaHeaders } from "@/lib/config/chromaConfig"
import { runPythonScript } from "@/lib/utils/pythonBridge"
import type { ChromaCollection } from "@/types/chroma"

export const dynamic = "force-dynamic"

export async function GET(
  request: Request
): Promise<NextResponse<ChromaCollection[] | { error: string }>> {
  const { searchParams } = new URL(request.url)
  const folderPath = searchParams.get("folderPath")
  
  // If folderPath is provided, use local mode
  if (folderPath) {
    try {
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
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Unknown error" },
        { status: 500 }
      )
    }
  }
  
  // Otherwise use server mode
  try {
    const { searchParams } = new URL(request.url)
    const apiKey = searchParams.get("apiKey")
    const baseURL = getChromaURL()
    const collectionsURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections`
    
    console.log('[COLLECTIONS LIST] Calling:', collectionsURL)

    const response = await fetch(collectionsURL, {
      method: "GET",
      headers: getChromaHeaders(apiKey),
      cache: "no-store",
    })
    
    console.log('[COLLECTIONS LIST] Response status:', response.status, response.statusText)

    if (!response.ok) {
      const errorText = await response.text().catch(() => response.statusText)
      return NextResponse.json(
        { error: `ChromaDB error: ${errorText}` },
        { status: response.status }
      )
    }

    const responseText = await response.text()
    console.log('[COLLECTIONS LIST] Raw response text length:', responseText.length)
    console.log('[COLLECTIONS LIST] Raw response text (first 500):', responseText.substring(0, 500))
    
    const data = JSON.parse(responseText)
    console.log('[COLLECTIONS LIST] Parsed data type:', typeof data)
    console.log('[COLLECTIONS LIST] Is array:', Array.isArray(data))
    console.log('[COLLECTIONS LIST] Length:', Array.isArray(data) ? data.length : 'not array')

    const collections: ChromaCollection[] = Array.isArray(data)
      ? data.map((col: any) => ({
          id: col.id || col.name || "",
          name: col.name || col.id || "",
          metadata: col.metadata || {},
          embeddingDimension: col.dimension || col.configuration_json?.embedding_function?.dimension || undefined,
          itemCount: undefined,
        }))
      : []

    const collectionsWithDimensions = await Promise.all(
      collections.map(async (col) => {
        if (col.embeddingDimension !== undefined) {
          return col
        }
        
        try {
          const infoURL = `${baseURL}/api/v2/tenants/default_tenant/databases/default_database/collections/${encodeURIComponent(col.name)}`
          const infoResponse = await fetch(infoURL, {
            method: "GET",
            headers: getChromaHeaders(apiKey),
            cache: "no-store",
          })
          
          if (infoResponse.ok) {
            const infoData = await infoResponse.json()
            return {
              ...col,
              embeddingDimension: infoData.dimension ?? infoData.configuration_json?.embedding_function?.dimension ?? undefined,
            }
          }
        } catch (e) {
          console.log('[COLLECTIONS LIST] Failed to fetch dimension for', col.name, e)
        }
        
        return col
      })
    )

    return NextResponse.json(collectionsWithDimensions)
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

