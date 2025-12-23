export interface ChromaCollection {
  id: string
  name: string
  metadata?: Record<string, unknown>
  embeddingDimension?: number
  itemCount?: number
}

export interface ChromaCollectionInfo {
  id: string
  name: string
  metadata?: Record<string, unknown>
  itemCount: number
  embeddingDimension: number
}

export interface ChromaItem {
  id: string
  document?: string
  metadata?: Record<string, unknown>
  embedding?: number[]
}

export interface PaginatedItemsResponse {
  items: ChromaItem[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export interface SearchResult {
  id: string
  document?: string
  metadata?: Record<string, unknown>
  distance?: number
  score?: number
}

export interface SearchResponse {
  results: SearchResult[]
  queryVector?: number[]
  queryText?: string
}

export interface EmbeddingData {
  id: string
  metadata?: Record<string, unknown>
  documentPreview?: string
  embedding: number[]
}

export interface ReducedEmbedding {
  id: string
  x: number
  y: number
  metadataPreview?: Record<string, unknown>
}

export interface ImportExportSummary {
  inserted: number
  skipped: number
  errored: number
  errors?: string[]
}


