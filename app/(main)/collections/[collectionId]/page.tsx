"use client"

import { useQuery } from "@tanstack/react-query"
import { useParams } from "next/navigation"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Database, Upload } from "lucide-react"
import dynamic from "next/dynamic"
import { fetchWithConnection } from "@/lib/utils/apiClient"
import { Button } from "@/components/ui/button"
import DocumentsTab from "./components/documents-tab"
import VectorsTab from "./components/vectors-tab"
import VectorSearchTab from "./components/vector-search-tab"
import FileUploadDialog from "./components/file-upload-dialog"

const VisualizationTab = dynamic(
  () => import("./components/visualization-tab"),
  { ssr: false, loading: () => <Skeleton className="h-96 w-full" /> }
)

async function fetchCollectionInfo(nameOrId: string) {
  const res = await fetchWithConnection(`/collection/info?name=${encodeURIComponent(nameOrId)}`, {
    method: "GET",
  })
  if (!res.ok) {
    const { extractErrorFromResponse } = await import("@/lib/utils/errorHandler")
    const errorMessage = await extractErrorFromResponse(res)
    throw new Error(errorMessage || "Failed to fetch collection info")
  }
  return res.json()
}

export default function CollectionPage() {
  const params = useParams()
  const collectionId = params.collectionId as string

  const { data: info, isLoading } = useQuery({
    queryKey: ["collection-info", collectionId],
    queryFn: () => fetchCollectionInfo(collectionId),
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  if (!info) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-red-600">
            Collection not found
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" />
              <CardTitle>{info.name}</CardTitle>
            </div>
            <FileUploadDialog collectionId={collectionId} />
          </div>
          <CardDescription>ID: {info.id}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <div className="text-sm text-muted-foreground">Items</div>
              <div className="text-2xl font-bold">{info.itemCount}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Dimensions</div>
              <div className="text-2xl font-bold">{info.embeddingDimension}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Metadata</div>
              <div className="text-sm">
                {info.metadata && Object.keys(info.metadata).length > 0
                  ? `${Object.keys(info.metadata).length} keys`
                  : "None"}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="documents" className="w-full">
        <TabsList>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="vectors">Vectors</TabsTrigger>
          <TabsTrigger value="search">Vector Search</TabsTrigger>
          <TabsTrigger value="visualization">Visualization</TabsTrigger>
        </TabsList>
        <TabsContent value="documents">
          <DocumentsTab collectionId={collectionId} />
        </TabsContent>
        <TabsContent value="vectors">
          <VectorsTab collectionId={collectionId} />
        </TabsContent>
        <TabsContent value="search">
          <VectorSearchTab collectionId={collectionId} />
        </TabsContent>
        <TabsContent value="visualization">
          <VisualizationTab collectionId={collectionId} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

