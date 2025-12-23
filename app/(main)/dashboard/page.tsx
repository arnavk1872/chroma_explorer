"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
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
import { Skeleton } from "@/components/ui/skeleton"
import { Plus, Trash2, Database, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { fetchWithConnection } from "@/lib/utils/apiClient"
import { extractErrorMessage } from "@/lib/utils/errorHandler"
import type { ChromaCollection } from "@/types/chroma"

async function fetchCollections(): Promise<ChromaCollection[]> {
  const res = await fetchWithConnection("/collections/list", {
    method: "GET",
  })
  if (!res.ok) {
    const { extractErrorFromResponse } = await import("@/lib/utils/errorHandler")
    const errorMessage = await extractErrorFromResponse(res)
    throw new Error(errorMessage || "Failed to fetch collections")
  }
  return res.json()
}

async function createCollection(name: string, metadata?: Record<string, unknown>) {
  const res = await fetchWithConnection("/collections/create", {
    method: "POST",
    body: JSON.stringify({ name, metadata }),
  })
  if (!res.ok) {
    const { extractErrorFromResponse } = await import("@/lib/utils/errorHandler")
    const errorMessage = await extractErrorFromResponse(res)
    throw new Error(errorMessage || "Failed to create collection")
  }
  return res.json()
}

async function deleteCollection(id: string, name: string) {
  const res = await fetchWithConnection("/collections/delete", {
    method: "DELETE",
    body: JSON.stringify({ name, id }),
  })
  if (!res.ok) {
    const { extractErrorFromResponse } = await import("@/lib/utils/errorHandler")
    const errorMessage = await extractErrorFromResponse(res)
    throw new Error(errorMessage || "Failed to delete collection")
  }
  return res.json()
}

export default function DashboardPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [createOpen, setCreateOpen] = useState(false)
  const [newCollectionName, setNewCollectionName] = useState("")
  const [deleteTarget, setDeleteTarget] = useState<ChromaCollection | null>(null)

  const { data: collections, isLoading, isFetching, error } = useQuery({
    queryKey: ["collections"],
    queryFn: fetchCollections,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const createMutation = useMutation({
    mutationFn: (name: string) => createCollection(name),
    onSuccess: async () => {
      setCreateOpen(false)
      setNewCollectionName("")
      await queryClient.invalidateQueries({ queryKey: ["collections"] })
      await queryClient.refetchQueries({ queryKey: ["collections"] })
      toast.success("Collection created successfully")
    },
    onError: (error: Error) => {
      toast.error(extractErrorMessage(error))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (collection: ChromaCollection) =>
      deleteCollection(collection.id, collection.name),
    onSuccess: async () => {
      setDeleteTarget(null)
      await queryClient.invalidateQueries({ queryKey: ["collections"] })
      await queryClient.refetchQueries({ queryKey: ["collections"] })
      toast.success("Collection deleted successfully")
    },
    onError: (error: Error) => {
      toast.error(extractErrorMessage(error))
    },
  })

  const handleCreate = () => {
    if (!newCollectionName.trim()) {
      toast.error("Collection name is required")
      return
    }
    createMutation.mutate(newCollectionName.trim())
  }

  const handleDelete = () => {
    if (deleteTarget) {
      deleteMutation.mutate(deleteTarget)
    }
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-red-600">
            Error: {extractErrorMessage(error)}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Collections</h1>
          <p className="text-muted-foreground">
            Manage your ChromaDB collections
          </p>
        </div>
        <Dialog 
          open={createOpen} 
          onOpenChange={(open) => {
            if (!open) {
              if (!createMutation.isPending) {
                setCreateOpen(false)
              }
            } else {
              setCreateOpen(true)
            }
          }}
        >
          <DialogTrigger asChild>
            <Button disabled={deleteMutation.isPending}>
              <Plus className="mr-2 h-4 w-4" />
              Create Collection
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Collection</DialogTitle>
              <DialogDescription>
                Enter a name for your new collection
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <Input
                placeholder="Collection name"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !createMutation.isPending) {
                    handleCreate()
                  }
                }}
                disabled={createMutation.isPending}
              />
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreate}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading || (isFetching && (createMutation.isPending || deleteMutation.isPending)) ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : collections && collections.length > 0 ? (
        <div className="relative">
          {(createMutation.isPending || deleteMutation.isPending) && (
            <div className="absolute inset-0 bg-background/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
              <div className="flex items-center gap-2 text-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>
                  {createMutation.isPending ? "Creating collection..." : "Deleting collection..."}
                </span>
              </div>
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {collections.map((collection) => (
              <Card
                key={collection.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => router.push(`/collections/${encodeURIComponent(collection.name)}`)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <Database className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">{collection.name}</CardTitle>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={(e) => {
                        e.stopPropagation()
                        setDeleteTarget(collection)
                      }}
                      disabled={createMutation.isPending || deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                  <CardDescription>ID: {collection.id}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    {collection.itemCount !== undefined && (
                      <div>
                        <span className="text-muted-foreground">Items: </span>
                        {collection.itemCount}
                      </div>
                    )}
                    {collection.embeddingDimension !== undefined && (
                      <div>
                        <span className="text-muted-foreground">Dimensions: </span>
                        {collection.embeddingDimension? collection.embeddingDimension : "Not configured"}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              No collections found. Create your first collection to get started.
            </div>
          </CardContent>
        </Card>
      )}

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Collection</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the collection &quot;
              {deleteTarget?.name}&quot;? This action cannot be undone and will
              permanently delete all items in this collection.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

