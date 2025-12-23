"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Upload, Loader2, FileText, X, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { fetchWithConnection } from "@/lib/utils/apiClient"
import { extractErrorMessage } from "@/lib/utils/errorHandler"
import { useSettingsStore } from "@/stores/settings-store"
import { useConnectionStore } from "@/stores/connection-store"
import { useQueryClient } from "@tanstack/react-query"

interface FileUploadDialogProps {
  collectionId: string
}

const ACCEPTED_FILE_TYPES = {
  "application/json": [".json"],
  "text/csv": [".csv"],
  "text/plain": [".txt"],
}

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

export default function FileUploadDialog({ collectionId }: FileUploadDialogProps) {
  const [open, setOpen] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [metadataFields, setMetadataFields] = useState<Array<{ key: string; value: string }>>([
    { key: "", value: "" },
  ])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { openaiApiKey, embeddingModel } = useSettingsStore()
  const { mode, localFolderPath } = useConnectionStore()
  const queryClient = useQueryClient()

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || [])
    
    const validFiles: File[] = []
    const errors: string[] = []

    for (const file of selectedFiles) {
      if (file.size > MAX_FILE_SIZE) {
        errors.push(`${file.name}: File size exceeds 10MB limit`)
        continue
      }

      const fileExtension = "." + file.name.split(".").pop()?.toLowerCase()
      const isValidType = Object.values(ACCEPTED_FILE_TYPES).some((extensions) =>
        extensions.includes(fileExtension)
      )

      if (!isValidType) {
        errors.push(
          `${file.name}: Invalid file type. Accepted types: JSON, CSV, TXT`
        )
        continue
      }

      validFiles.push(file)
    }

    if (errors.length > 0) {
      errors.forEach((error) => toast.error(error))
    }

    if (validFiles.length > 0) {
      setFiles((prev) => [...prev, ...validFiles])
      toast.success(`${validFiles.length} file(s) selected`)
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const addMetadataField = () => {
    setMetadataFields((prev) => [...prev, { key: "", value: "" }])
  }

  const removeMetadataField = (index: number) => {
    setMetadataFields((prev) => prev.filter((_, i) => i !== index))
  }

  const updateMetadataField = (index: number, field: "key" | "value", value: string) => {
    setMetadataFields((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    )
  }

  const getMetadataObject = () => {
    const metadata: Record<string, string> = {}
    metadataFields.forEach((field) => {
      if (field.key.trim() && field.value.trim()) {
        metadata[field.key.trim()] = field.value.trim()
      }
    })
    return Object.keys(metadata).length > 0 ? metadata : null
  }

  const handleUpload = async () => {
    if (files.length === 0) {
      toast.error("Please select at least one file")
      return
    }

    if (!openaiApiKey || !embeddingModel) {
      toast.error("Please configure OpenAI API key and embedding model in Settings")
      return
    }

    setUploading(true)

    try {
      const additionalMetadata = getMetadataObject()
      
      for (const file of files) {
        const formData = new FormData()
        formData.append("file", file)
        formData.append("collectionId", collectionId)
        formData.append("openaiApiKey", openaiApiKey)
        formData.append("embeddingModel", embeddingModel)
        
        if (additionalMetadata) {
          formData.append("additionalMetadata", JSON.stringify(additionalMetadata))
        }
        
        if (mode === "local" && localFolderPath) {
          formData.append("folderPath", localFolderPath)
        }

        const endpoint = mode === "local" 
          ? `/collection/upload?folderPath=${encodeURIComponent(localFolderPath || "")}`
          : "/collection/upload"
        
        const res = await fetchWithConnection(endpoint, {
          method: "POST",
          body: formData,
        })

        if (!res.ok) {
          const { extractErrorFromResponse } = await import("@/lib/utils/errorHandler")
          const errorMessage = await extractErrorFromResponse(res)
          throw new Error(errorMessage || `Failed to upload ${file.name}`)
        }

        const result = await res.json()
        toast.success(
          `${file.name}: ${result.inserted} items added, ${result.errors?.length || 0} errors`
        )
      }

      setFiles([])
      setMetadataFields([{ key: "", value: "" }])
      setOpen(false)
      await queryClient.invalidateQueries({ queryKey: ["collection-info", collectionId] })
      await queryClient.invalidateQueries({ queryKey: ["collection-items", collectionId] })
      await queryClient.refetchQueries({ queryKey: ["collection-info", collectionId] })
      await queryClient.refetchQueries({ queryKey: ["collection-items", collectionId] })
      toast.success("All files uploaded successfully")
    } catch (error) {
      toast.error(extractErrorMessage(error) || "Failed to upload files")
    } finally {
      setUploading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Upload className="mr-2 h-4 w-4" />
          Upload Files
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Upload Files to Collection</DialogTitle>
          <DialogDescription>
            Select files to add to this collection. Files will be processed and embeddings will be generated using your configured OpenAI settings.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".json,.csv,.txt"
                onChange={handleFileSelect}
                className="hidden"
                id="file-upload"
              />
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                <Upload className="mr-2 h-4 w-4" />
                Select Files
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Accepted formats: JSON, CSV, TXT (max 10MB per file)
            </p>
            <div className="text-xs text-muted-foreground space-y-1">
              <p><strong>JSON format:</strong> Array of objects with &quot;id&quot;, &quot;document&quot;, and optional &quot;metadata&quot;</p>
              <p><strong>CSV format:</strong> Headers: id, document, metadata (JSON string)</p>
              <p><strong>TXT format:</strong> One document per line (IDs will be auto-generated)</p>
            </div>
          </div>

          {files.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-medium">Selected Files:</div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {files.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2 border rounded-md"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{file.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({(file.size / 1024).toFixed(2)} KB)
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => removeFile(index)}
                      disabled={uploading}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Additional Metadata (Optional)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addMetadataField}
                disabled={uploading}
              >
                <Plus className="mr-1 h-3 w-3" />
                Add Field
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Add metadata fields that will be applied to all items in the uploaded files. Items with existing metadata will have these fields merged.
            </p>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {metadataFields.map((field, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    placeholder="Key"
                    value={field.key}
                    onChange={(e) => updateMetadataField(index, "key", e.target.value)}
                    disabled={uploading}
                    className="flex-1"
                  />
                  <Input
                    placeholder="Value"
                    value={field.value}
                    onChange={(e) => updateMetadataField(index, "value", e.target.value)}
                    disabled={uploading}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeMetadataField(index)}
                    disabled={uploading || metadataFields.length === 1}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              setFiles([])
              setMetadataFields([{ key: "", value: "" }])
              setOpen(false)
            }}
            disabled={uploading}
          >
            Cancel
          </Button>
          <Button onClick={handleUpload} disabled={uploading || files.length === 0}>
            {uploading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Upload {files.length > 0 && `(${files.length})`}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

