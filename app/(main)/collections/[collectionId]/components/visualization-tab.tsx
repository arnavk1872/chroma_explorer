"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts"
import { toast } from "sonner"
import { fetchWithConnection } from "@/lib/utils/apiClient"
import type { EmbeddingData, ReducedEmbedding } from "@/types/chroma"

interface VisualizationTabProps {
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

async function reduceEmbeddings(
  embeddings: EmbeddingData[]
): Promise<ReducedEmbedding[]> {
  const res = await fetchWithConnection("/embeddings/reduce", {
    method: "POST",
    body: JSON.stringify({ embeddings }),
  })

  if (!res.ok) {
    const { extractErrorFromResponse } = await import("@/lib/utils/errorHandler")
    const errorMessage = await extractErrorFromResponse(res)
    throw new Error(errorMessage || "Failed to reduce embeddings")
  }
  return res.json()
}

export default function VisualizationTab({ collectionId }: VisualizationTabProps) {
  const [limit, setLimit] = useState(200)
  const [colorBy, setColorBy] = useState<string>("")

  const { data: embeddings, isLoading: embeddingsLoading } = useQuery({
    queryKey: ["embeddings", collectionId, limit],
    queryFn: () => fetchEmbeddings(collectionId, limit),
    enabled: limit > 0 && limit <= 10000,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const { data: reduced, isLoading: reducing } = useQuery({
    queryKey: ["reduced-embeddings", collectionId, limit, embeddings],
    queryFn: () => reduceEmbeddings(embeddings!),
    enabled: !!embeddings && embeddings.length > 0,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const getColorForPoint = (point: ReducedEmbedding): string => {
    if (!colorBy || !point.metadataPreview?.[colorBy]) {
      return "#8884d8"
    }

    const value = String(point.metadataPreview[colorBy])
    const hash = value.split("").reduce((acc, char) => {
      return char.charCodeAt(0) + ((acc << 5) - acc)
    }, 0)
    const hue = Math.abs(hash % 360)
    return `hsl(${hue}, 70%, 50%)`
  }

  const chartData = reduced?.map((point) => ({
    x: point.x,
    y: point.y,
    id: point.id,
    metadata: point.metadataPreview,
  })) || []

  const metadataKeys = new Set<string>()
  embeddings?.forEach((emb) => {
    if (emb.metadata) {
      Object.keys(emb.metadata).forEach((key) => metadataKeys.add(key))
    }
  })

  if (embeddingsLoading || reducing) {
    return <Skeleton className="h-96 w-full" />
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
          <div className="flex flex-col gap-4 md:flex-row md:items-end">
            <div className="space-y-2">
              <label className="text-sm font-medium">Point Limit</label>
              <Input
                type="number"
                min={1}
                max={10000}
                value={limit}
                onChange={(e) => setLimit(parseInt(e.target.value, 10) || 200)}
                className="w-32"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Color By Metadata Key</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={colorBy}
                onChange={(e) => setColorBy(e.target.value)}
              >
                <option value="">None</option>
                {Array.from(metadataKeys).map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="X"
                  label={{ value: "PC1", position: "insideBottom", offset: -5 }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="Y"
                  label={{ value: "PC2", angle: -90, position: "insideLeft" }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload[0]) {
                      const data = payload[0].payload as typeof chartData[0]
                      return (
                        <div className="rounded-lg border bg-background p-3 shadow-md">
                          <div className="text-sm font-medium mb-2">
                            ID: {data.id.substring(0, 20)}...
                          </div>
                          {data.metadata && (
                            <div className="text-xs space-y-1">
                              {Object.entries(data.metadata).map(([key, value]) => (
                                <div key={key}>
                                  <span className="font-medium">{key}:</span>{" "}
                                  {String(value)}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    }
                    return null
                  }}
                />
                <Scatter data={chartData} fill="#8884d8">
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={getColorForPoint(reduced![index])}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}


