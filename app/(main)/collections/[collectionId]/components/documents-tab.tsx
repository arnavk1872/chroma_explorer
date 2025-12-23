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
import { Skeleton } from "@/components/ui/skeleton"
import { ChevronLeft, ChevronRight, Search, Eye, Trash2, Edit } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useQueryClient } from "@tanstack/react-query"
import { fetchWithConnection } from "@/lib/utils/apiClient"
import { extractErrorMessage } from "@/lib/utils/errorHandler"
import type { PaginatedItemsResponse, ChromaItem } from "@/types/chroma"
import { useSettingsStore } from "@/stores/settings-store"

interface DocumentsTabProps {
  collectionId: string
}

async function fetchItems(
  collectionId: string,
  page: number,
  pageSize: number,
  searchText?: string,
  metadata?: Record<string, unknown>
): Promise<PaginatedItemsResponse> {
  const res = await fetchWithConnection("/collection/items", {
    method: "POST",
    body: JSON.stringify({
      name: collectionId,
      id: collectionId,
      page,
      pageSize,
      searchText,
      metadata,
    }),
  })

  if (!res.ok) {
    const { extractErrorFromResponse } = await import("@/lib/utils/errorHandler")
    const errorMessage = await extractErrorFromResponse(res)
    throw new Error(errorMessage || "Failed to fetch items")
  }
  return res.json()
}

export default function DocumentsTab({ collectionId }: DocumentsTabProps) {
  const [page, setPage] = useState(1)
  const [pageSize] = useState(50)
  const [searchText, setSearchText] = useState("")
  const [selectedItem, setSelectedItem] = useState<ChromaItem | null>(null)
  const [editingItem, setEditingItem] = useState<ChromaItem | null>(null)
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null)
  const [filterKey, setFilterKey] = useState("")
  const [filterValue, setFilterValue] = useState("")
  const queryClient = useQueryClient()
  const { openaiApiKey, embeddingModel } = useSettingsStore()

  const { data, isLoading, error } = useQuery({
    queryKey: ["collection-items", collectionId, page, pageSize, searchText, filterKey, filterValue],
    queryFn: () =>
      fetchItems(
        collectionId,
        page,
        pageSize,
        searchText || undefined,
        filterKey && filterValue ? { [filterKey]: filterValue } : undefined
      ),
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    placeholderData: (previousData) => previousData,
  })

  const handleSearch = () => {
    setPage(1)
  }

  const handleFilter = () => {
    if (filterKey && filterValue) {
      setPage(1)
    }
  }

  const handleDelete = async (itemId: string) => {
    try {
      const res = await fetchWithConnection("/collection/item/delete", {
        method: "DELETE",
        body: JSON.stringify({
          collectionName: collectionId,
          ids: [itemId],
        }),
      })

      if (!res.ok) {
        const { extractErrorFromResponse } = await import("@/lib/utils/errorHandler")
        const errorMessage = await extractErrorFromResponse(res)
        throw new Error(errorMessage || "Failed to delete item")
      }

      toast.success("Item deleted successfully")
      queryClient.invalidateQueries({ queryKey: ["collection-items", collectionId] })
      queryClient.invalidateQueries({ queryKey: ["collection-info", collectionId] })
      setDeleteItemId(null)
    } catch (error) {
      toast.error(extractErrorMessage(error) || "Failed to delete item")
    }
  }

  const handleUpdate = async (item: ChromaItem, newDocument?: string, newMetadata?: Record<string, unknown>) => {
    try {
      if (newDocument !== undefined && (!openaiApiKey || !embeddingModel)) {
        toast.error("Configure OpenAI API key and embedding model before updating documents")
        return
      }

      const body: Record<string, unknown> = {
        collectionName: collectionId,
        id: item.id,
        document: newDocument !== undefined ? newDocument : item.document,
        metadata: newMetadata !== undefined ? newMetadata : item.metadata,
      }

      if (newDocument !== undefined && openaiApiKey && embeddingModel) {
        body.openaiApiKey = openaiApiKey
        body.embeddingModel = embeddingModel
      }

      const res = await fetchWithConnection("/collection/item/update", {
        method: "PUT",
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const { extractErrorFromResponse } = await import("@/lib/utils/errorHandler")
        const errorMessage = await extractErrorFromResponse(res)
        throw new Error(errorMessage || "Failed to update item")
      }

      toast.success("Item updated successfully")
      queryClient.invalidateQueries({ queryKey: ["collection-items", collectionId] })
      setEditingItem(null)
    } catch (error) {
      toast.error(extractErrorMessage(error) || "Failed to update item")
    }
  }

  if (error) {
    return (
      <div className="text-center text-red-600">
        Error: {extractErrorMessage(error)}
      </div>
    )
  }

  const metadataKeys = new Set<string>()
  data?.items.forEach((item) => {
    if (item.metadata) {
      Object.keys(item.metadata).forEach((key) => metadataKeys.add(key))
    }
  })
  const commonMetadataKeys = Array.from(metadataKeys).slice(0, 5)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="flex flex-1 gap-2">
          <Input
            placeholder="Search documents..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSearch()
              }
            }}
          />
          <Button onClick={handleSearch}>
            <Search className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex gap-2">
          <Input
            placeholder="Metadata key"
            value={filterKey}
            onChange={(e) => setFilterKey(e.target.value)}
            className="w-32"
          />
          <Input
            placeholder="Value"
            value={filterValue}
            onChange={(e) => setFilterValue(e.target.value)}
            className="w-32"
          />
          <Button variant="outline" onClick={handleFilter}>
            Filter
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : data && data.items.length > 0 ? (
        <>
          <div className="rounded-md border">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left text-sm font-medium">ID</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Document</th>
                    {commonMetadataKeys.map((key) => (
                      <th key={key} className="px-4 py-3 text-left text-sm font-medium">
                        {key}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id} className="border-b hover:bg-muted/50">
                      <td className="px-4 py-3 text-sm font-mono text-xs">
                        {item.id.substring(0, 20)}...
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {item.document
                          ? item.document.substring(0, 100) + "..."
                          : "(no document)"}
                      </td>
                      {commonMetadataKeys.map((key) => (
                        <td key={key} className="px-4 py-3 text-sm text-muted-foreground">
                          {item.metadata?.[key] !== undefined
                            ? String(item.metadata[key])
                            : "-"}
                        </td>
                      ))}
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSelectedItem(item)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setEditingItem(item)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteItemId(item.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Showing {((page - 1) * pageSize) + 1} to{" "}
              {Math.min(page * pageSize, data.totalItems)} of {data.totalItems} items
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= data.totalPages}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="text-center text-muted-foreground py-8">
          No items found
        </div>
      )}

      <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Item Details</DialogTitle>
            <DialogDescription>ID: {selectedItem?.id}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedItem?.document && (
              <div>
                <div className="text-sm font-medium mb-2">Document</div>
                <div className="rounded-md border p-3 bg-muted/50 font-mono text-sm whitespace-pre-wrap">
                  {selectedItem.document}
                </div>
              </div>
            )}
            {selectedItem?.metadata && (
              <div>
                <div className="text-sm font-medium mb-2">Metadata</div>
                <div className="rounded-md border p-3 bg-muted/50">
                  <pre className="text-sm">
                    {JSON.stringify(selectedItem.metadata, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Item</DialogTitle>
            <DialogDescription>ID: {editingItem?.id}</DialogDescription>
          </DialogHeader>
          {editingItem && (
            <EditItemForm
              item={editingItem}
              onSave={(doc, meta) => handleUpdate(editingItem, doc, meta)}
              onCancel={() => setEditingItem(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteItemId} onOpenChange={(open) => !open && setDeleteItemId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Item</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this item? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteItemId && handleDelete(deleteItemId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function EditItemForm({
  item,
  onSave,
  onCancel,
}: {
  item: ChromaItem
  onSave: (doc?: string, meta?: Record<string, unknown>) => void
  onCancel: () => void
}) {
  const [document, setDocument] = useState(item.document || "")
  const [metadataText, setMetadataText] = useState(
    JSON.stringify(item.metadata || {}, null, 2)
  )

  const handleSave = () => {
    try {
      const meta = metadataText.trim() ? JSON.parse(metadataText) : {}
      onSave(document || undefined, meta)
    } catch (e) {
      toast.error("Invalid JSON in metadata field")
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-medium mb-2 block">Document</label>
        <textarea
          className="w-full min-h-32 rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={document}
          onChange={(e) => setDocument(e.target.value)}
        />
      </div>
      <div>
        <label className="text-sm font-medium mb-2 block">Metadata (JSON)</label>
        <textarea
          className="w-full min-h-32 rounded-md border border-input bg-background px-3 py-2 text-sm font-mono"
          value={metadataText}
          onChange={(e) => setMetadataText(e.target.value)}
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSave}>Save</Button>
      </div>
    </div>
  )
}

