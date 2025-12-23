"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Search, Eye } from "lucide-react"
import { toast } from "sonner"
import { fetchWithConnection } from "@/lib/utils/apiClient"
import { extractErrorMessage } from "@/lib/utils/errorHandler"
import { useSettingsStore } from "@/stores/settings-store"
import type { SearchResponse, SearchResult } from "@/types/chroma"

interface VectorSearchTabProps {
  collectionId: string
}

export default function VectorSearchTab({ collectionId }: VectorSearchTabProps) {
  const { openaiApiKey, embeddingModel } = useSettingsStore()
  const [searchMode, setSearchMode] = useState<"vector" | "text">("text")
  const [vectorText, setVectorText] = useState("")
  const [queryText, setQueryText] = useState("")
  const [topK, setTopK] = useState(10)
  const [results, setResults] = useState<SearchResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [selectedResult, setSelectedResult] = useState<SearchResult | null>(null)

  const validateAndParseVector = (text: string): number[] | null => {
    try {
      const parsed = JSON.parse(text)
      if (!Array.isArray(parsed)) {
        return null
      }
      if (parsed.length === 0) {
        return null
      }
      if (!parsed.every((n) => typeof n === "number" && !isNaN(n))) {
        return null
      }
      return parsed
    } catch {
      return null
    }
  }

  const handleSearch = async () => {
    if (searchMode === "vector") {
      const vector = validateAndParseVector(vectorText)
      if (!vector) {
        toast.error("Invalid vector format. Expected a JSON array of numbers.")
        return
      }

      setLoading(true)
      try {
        const res = await fetchWithConnection("/collection/search", {
          method: "POST",
          body: JSON.stringify({
            id: collectionId,
            name: collectionId,
            vector,
            topK,
          }),
        })

        if (!res.ok) {
          const { extractErrorFromResponse } = await import("@/lib/utils/errorHandler")
          const errorMessage = await extractErrorFromResponse(res)
          throw new Error(errorMessage || "Search failed")
        }

        const data: SearchResponse = await res.json()
        setResults(data)
      } catch (error) {
        toast.error(extractErrorMessage(error) || "Failed to perform search")
      } finally {
        setLoading(false)
      }
    } else {
      if (!queryText.trim()) {
        toast.error("Please enter a search query")
        return
      }

      setLoading(true)
      try {
        const res = await fetchWithConnection("/collection/search", {
          method: "POST",
          body: JSON.stringify({
            id: collectionId,
            name: collectionId,
            queryText: queryText.trim(),
            topK,
            ...(openaiApiKey && embeddingModel ? {
              openaiApiKey,
              embeddingModel,
            } : {}),
          }),
        })

        if (!res.ok) {
          const { extractErrorFromResponse } = await import("@/lib/utils/errorHandler")
          const errorMessage = await extractErrorFromResponse(res)
          throw new Error(errorMessage || "Search failed")
        }

        const data: SearchResponse = await res.json()
        setResults(data)
      } catch (error) {
        toast.error(extractErrorMessage(error) || "Failed to perform search")
      } finally {
        setLoading(false)
      }
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Search Mode</label>
            <div className="flex gap-2">
              <Button
                variant={searchMode === "text" ? "default" : "outline"}
                size="sm"
                onClick={() => setSearchMode("text")}
              >
                Text Search
              </Button>
              <Button
                variant={searchMode === "vector" ? "default" : "outline"}
                size="sm"
                onClick={() => setSearchMode("vector")}
              >
                Vector Search
              </Button>
            </div>
          </div>

          {searchMode === "text" ? (
            <div className="space-y-2">
              <label className="text-sm font-medium">Query Text</label>
              <Input
                placeholder="Enter your search query..."
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSearch()
                  }
                }}
              />
              <p className="text-xs text-muted-foreground">
                {openaiApiKey && embeddingModel
                  ? `Using OpenAI ${embeddingModel} to generate embeddings`
                  : "ChromaDB will convert your text to an embedding using the collection's embedding function"}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="text-sm font-medium">Vector (JSON array)</label>
              <textarea
                className="w-full min-h-32 rounded-md border border-input bg-background px-3 py-2 text-sm font-mono"
                placeholder='[0.1, 0.2, 0.3, ...]'
                value={vectorText}
                onChange={(e) => setVectorText(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Enter a JSON array of numbers representing your query vector
              </p>
            </div>
          )}

          <div className="flex items-center gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Top K</label>
              <Input
                type="number"
                min={1}
                max={100}
                value={topK}
                onChange={(e) => setTopK(parseInt(e.target.value, 10) || 10)}
                className="w-24"
              />
            </div>
            <Button onClick={handleSearch} disabled={loading} className="mt-6">
              {loading ? (
                "Searching..."
              ) : (
                <>
                  <Search className="mr-2 h-4 w-4" />
                  Search
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {results && (
        <div className="space-y-2">
          <div className="text-sm font-medium">
            Found {results.results.length} results
          </div>
          <div className="rounded-md border">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left text-sm font-medium">Rank</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Score</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Distance</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Document</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {results.results.map((result, idx) => (
                    <tr key={result.id} className="border-b hover:bg-muted/50">
                      <td className="px-4 py-3 text-sm font-medium">{idx + 1}</td>
                      <td className="px-4 py-3 text-sm">
                        {result.score !== undefined
                          ? result.score.toFixed(4)
                          : "-"}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {result.distance !== undefined
                          ? result.distance.toFixed(4)
                          : "-"}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {result.document
                          ? result.document.substring(0, 100) + "..."
                          : "(no document)"}
                      </td>
                      <td className="px-4 py-3">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedResult(result)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <Dialog
        open={!!selectedResult}
        onOpenChange={(open) => !open && setSelectedResult(null)}
      >
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Search Result Details</DialogTitle>
            <DialogDescription>ID: {selectedResult?.id}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedResult?.score !== undefined && (
              <div>
                <div className="text-sm font-medium mb-1">Similarity Score</div>
                <div className="text-lg">{selectedResult.score.toFixed(6)}</div>
              </div>
            )}
            {selectedResult?.distance !== undefined && (
              <div>
                <div className="text-sm font-medium mb-1">Distance</div>
                <div className="text-lg">{selectedResult.distance.toFixed(6)}</div>
              </div>
            )}
            {selectedResult?.document && (
              <div>
                <div className="text-sm font-medium mb-2">Document</div>
                <div className="rounded-md border p-3 bg-muted/50 font-mono text-sm whitespace-pre-wrap">
                  {selectedResult.document}
                </div>
              </div>
            )}
            {selectedResult?.metadata && (
              <div>
                <div className="text-sm font-medium mb-2">Metadata</div>
                <div className="rounded-md border p-3 bg-muted/50">
                  <pre className="text-sm">
                    {JSON.stringify(selectedResult.metadata, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}


