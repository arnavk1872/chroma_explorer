"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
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
import { Skeleton } from "@/components/ui/skeleton"
import { Eye, Download } from "lucide-react"
import { toast } from "sonner"
import { fetchWithConnection } from "@/lib/utils/apiClient"
import type { EmbeddingData } from "@/types/chroma"
import { extractErrorMessage } from "@/lib/utils/errorHandler"

interface VectorsTabProps {
  collectionId: string
}

async function fetchEmbeddings(
  collectionId: string,
  limit: number
): Promise<EmbeddingData[]> {
  const res = await fetchWithConnection("/embeddings/fetch", {
    method: "POST",
    body: JSON.stringify({ id: collectionId, name: collectionId, limit }),
  })

  if (!res.ok) {
    const { extractErrorFromResponse } = await import("@/lib/utils/errorHandler")
    const errorMessage = await extractErrorFromResponse(res)
    throw new Error(errorMessage || "Failed to fetch embeddings")
  }
  return res.json()
}

export default function VectorsTab({ collectionId }: VectorsTabProps) {
  const [limit, setLimit] = useState(100)
  const [selectedEmbedding, setSelectedEmbedding] = useState<EmbeddingData | null>(null)

  const { data: embeddings, isLoading, error } = useQuery({
    queryKey: ["embeddings", collectionId, limit],
    queryFn: () => fetchEmbeddings(collectionId, limit),
    enabled: limit > 0 && limit <= 1000,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const copyVector = (vector: number[]) => {
    navigator.clipboard.writeText(JSON.stringify(vector))
    toast.success("Vector copied to clipboard")
  }

  if (error) {
    return (
      <div className="text-center text-red-600">
        Error: {extractErrorMessage(error)}
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    )
  }

  if (!embeddings || embeddings.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        No embeddings found
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex items-center gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Limit</label>
              <Input
                type="number"
                min={1}
                max={1000}
                value={limit}
                onChange={(e) => setLimit(parseInt(e.target.value, 10) || 100)}
                className="w-32"
              />
            </div>
            <div className="text-sm text-muted-foreground mt-6">
              Showing {embeddings.length} embeddings
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {embeddings.map((emb) => (
          <Card key={emb.id}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="font-mono text-xs text-muted-foreground mb-2">
                    ID: {emb.id}
                  </div>
                  {emb.documentPreview && (
                    <div className="text-sm mb-2">
                      {emb.documentPreview}
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground">
                    Dimensions: {emb.embedding.length}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyVector(emb.embedding)}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Copy
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedEmbedding(emb)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog
        open={!!selectedEmbedding}
        onOpenChange={(open) => !open && setSelectedEmbedding(null)}
      >
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Embedding Details</DialogTitle>
            <DialogDescription>ID: {selectedEmbedding?.id}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedEmbedding?.documentPreview && (
              <div>
                <div className="text-sm font-medium mb-2">Document Preview</div>
                <div className="rounded-md border p-3 bg-muted/50 text-sm">
                  {selectedEmbedding.documentPreview}
                </div>
              </div>
            )}
            {selectedEmbedding?.metadata && (
              <div>
                <div className="text-sm font-medium mb-2">Metadata</div>
                <div className="rounded-md border p-3 bg-muted/50">
                  <pre className="text-xs overflow-auto">
                    {JSON.stringify(selectedEmbedding.metadata, null, 2)}
                  </pre>
                </div>
              </div>
            )}
            <div>
              <div className="text-sm font-medium mb-2">
                Embedding Vector ({selectedEmbedding?.embedding.length} dimensions)
              </div>
              <div className="rounded-md border p-3 bg-muted/50 max-h-60 overflow-auto">
                <pre className="text-xs font-mono">
                  {JSON.stringify(selectedEmbedding?.embedding, null, 2)}
                </pre>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() =>
                  selectedEmbedding &&
                  copyVector(selectedEmbedding.embedding)
                }
              >
                <Download className="h-4 w-4 mr-2" />
                Copy Vector
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
