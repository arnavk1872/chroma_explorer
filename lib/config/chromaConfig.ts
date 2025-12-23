const DEFAULT_CHROMA_URL = "http://localhost:8000"

function getChromaBaseURL(): string {
  const serverUrl = process.env.CHROMA_BASE_URL
  const clientUrl = process.env.NEXT_PUBLIC_CHROMA_BASE_URL

  if (typeof window === "undefined") {
    if (serverUrl) {
      return serverUrl
    }
    if (clientUrl) {
      return clientUrl
    }
    return DEFAULT_CHROMA_URL
  }

  if (clientUrl) {
    return clientUrl
  }
  return DEFAULT_CHROMA_URL
}

export function getChromaURL(): string {
  const url = getChromaBaseURL()
  
  if (!url || url.trim() === "") {
    throw new Error(
      "ChromaDB base URL is not configured. Set CHROMA_BASE_URL (server) or NEXT_PUBLIC_CHROMA_BASE_URL (client) environment variable."
    )
  }

  try {
    new URL(url)
  } catch {
    throw new Error(`Invalid ChromaDB base URL: ${url}`)
  }

  return url.replace(/\/$/, "")
}

export function getChromaHeaders(apiKey?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  }
  
  if (apiKey) {
    headers["X-Chroma-API-Key"] = apiKey
  }
  
  return headers
}

