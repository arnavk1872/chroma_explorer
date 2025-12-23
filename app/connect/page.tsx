"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useConnectionStore } from "@/stores/connection-store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, CheckCircle2, XCircle, AlertCircle, Server, Folder, FolderOpen } from "lucide-react"
import { toast } from "sonner"

type ConnectionMode = "server" | "local"

export default function ConnectPage() {
  const router = useRouter()
  const { 
    mode, 
    url, 
    apiKey, 
    localFolderPath,
    status, 
    errorMessage, 
    setConnectionConfig, 
    setLocalFolderConfig,
    setMode,
    testConnection 
  } = useConnectionStore()
  const [localUrl, setLocalUrl] = useState(url)
  const [localApiKey, setLocalApiKey] = useState(apiKey || "")
  const [localFolder, setLocalFolder] = useState(localFolderPath || "")
  const [isPickingFolder, setIsPickingFolder] = useState(false)
  const [hasUserSelectedFolder, setHasUserSelectedFolder] = useState(false)

  const handlePickFolder = async () => {
    if (typeof window === "undefined" || !("showDirectoryPicker" in window)) {
      const input = document.createElement("input")
      input.type = "file"
      input.setAttribute("webkitdirectory", "true")
      input.setAttribute("directory", "true")
      input.style.display = "none"
      
      input.onchange = (e: any) => {
        const files = e.target.files
        if (files && files.length > 0) {
          const firstFile = files[0]
          const path = (firstFile as any).path || firstFile.webkitRelativePath
          
          if (path) {
            let folderPath = ""
            if ((firstFile as any).path) {
              folderPath = path.substring(0, path.lastIndexOf("/"))
            } else if (firstFile.webkitRelativePath) {
              const parts = firstFile.webkitRelativePath.split("/")
              if (parts.length > 1) {
                const folderName = parts[0]
                setLocalFolder(folderName)
                toast.info(`Selected folder: "${folderName}". Please enter the full path manually.`)
                document.body.removeChild(input)
                return
              }
            }
            
            if (folderPath) {
              setLocalFolder(folderPath)
              setHasUserSelectedFolder(true)
              toast.success("Folder selected successfully!")
            } else {
              const folderName = files[0].webkitRelativePath?.split("/")[0] || "selected folder"
              setLocalFolder(folderName)
              setHasUserSelectedFolder(true)
              toast.info(`Selected folder: "${folderName}". Please enter the full path manually.`)
            }
          } else {
            const folderName = files[0].webkitRelativePath?.split("/")[0] || "selected folder"
            setLocalFolder(folderName)
            setHasUserSelectedFolder(true)
            toast.info(`Selected folder: "${folderName}". Please enter the full path manually.`)
          }
        }
        document.body.removeChild(input)
      }
      
      document.body.appendChild(input)
      input.click()
      return
    }

    setIsPickingFolder(true)
    try {
      const directoryHandle = await (window as any).showDirectoryPicker({
        mode: "readwrite",
      })
      
      const folderName = directoryHandle.name
      let folderPath = ""
      
      try {
        if ((directoryHandle as any).path) {
          folderPath = (directoryHandle as any).path
        }
      } catch {}
      
      if (!folderPath) {
        try {
          const entries: any[] = []
          for await (const entry of directoryHandle.values()) {
            entries.push(entry)
            if (entries.length >= 1) break
          }
          
          if (entries.length > 0) {
            const firstEntry = entries[0]
            if (firstEntry.kind === "file") {
              const fileHandle = firstEntry
              try {
                const file = await fileHandle.getFile()
                if ((file as any).path) {
                  const filePath = (file as any).path
                  folderPath = filePath.substring(0, filePath.lastIndexOf("/"))
                } else if ((file as any).webkitRelativePath) {
                  const relPath = (file as any).webkitRelativePath
                  folderPath = relPath.substring(0, relPath.lastIndexOf("/"))
                }
              } catch {}
            } else if (firstEntry.kind === "directory") {
              try {
                const subDirHandle = firstEntry
                const subEntries: any[] = []
                for await (const subEntry of subDirHandle.values()) {
                  subEntries.push(subEntry)
                  if (subEntries.length >= 1) break
                }
                if (subEntries.length > 0 && subEntries[0].kind === "file") {
                  const file = await subEntries[0].getFile()
                  if ((file as any).path) {
                    const filePath = (file as any).path
                    folderPath = filePath.substring(0, filePath.lastIndexOf("/" + folderName))
                  }
                }
              } catch {}
            }
          }
        } catch {}
      }
      
      if (!folderPath) {
        try {
          const fileHandle = await directoryHandle.getFileHandle(".DS_Store", { create: false }).catch(() => null)
          if (fileHandle) {
            const file = await fileHandle.getFile()
            if ((file as any).path) {
              const filePath = (file as any).path
              folderPath = filePath.substring(0, filePath.lastIndexOf("/"))
            }
          }
        } catch {}
      }
      
      let isChromaDBFolder = false
      let entries: string[] = []
      
      try {
        for await (const entry of directoryHandle.values()) {
          entries.push(entry.name)
          if (entries.length >= 10) break
        }
        isChromaDBFolder = entries.some(name => 
          name.includes(".sqlite") || 
          name.includes("chroma") || 
          name === "chroma.sqlite3" ||
          name.includes("chroma.sqlite")
        )
      } catch {}
      
      if (!folderPath && isChromaDBFolder) {
        try {
          const sqliteFiles = entries.filter(name => name.includes(".sqlite") || name.includes("chroma"))
          if (sqliteFiles.length > 0) {
            const fileHandle = await directoryHandle.getFileHandle(sqliteFiles[0], { create: false })
            const file = await fileHandle.getFile()
            if ((file as any).path) {
              const filePath = (file as any).path
              folderPath = filePath.substring(0, filePath.lastIndexOf("/"))
            }
          }
        } catch {}
      }
      
      if (folderPath) {
        setLocalFolder(folderPath)
        setHasUserSelectedFolder(true)
        
        if (isChromaDBFolder) {
          toast.success("ChromaDB folder detected!")
        } else {
          toast.success("Folder selected successfully!")
        }
      } else {
        setLocalFolder("")
        setHasUserSelectedFolder(true)
        if (isChromaDBFolder) {
          toast.warning(`ChromaDB folder detected but could not extract the full path. Please enter the full path manually for "${folderName}".`)
        } else {
          toast.warning(`Could not automatically detect the full path for "${folderName}". Please enter the full path manually in the input field below.`)
        }
      }
      
    } catch (error: any) {
      if (error.name !== "AbortError") {
        toast.error("Failed to pick folder: " + (error.message || "Unknown error"))
      }
    } finally {
      setIsPickingFolder(false)
    }
  }

  useEffect(() => {
    setLocalUrl(url)
    setLocalApiKey(apiKey || "")
    if (!hasUserSelectedFolder) {
      setLocalFolder(localFolderPath || "")
    }
  }, [url, apiKey, localFolderPath, hasUserSelectedFolder])

  useEffect(() => {
    if (status === "connected") {
      router.push("/dashboard")
    }
  }, [status, router])

  const handleTest = async () => {
    if (mode === "server") {
      setConnectionConfig(localUrl, localApiKey || null)
    } else {
      setLocalFolderConfig(localFolder)
    }
    await testConnection()
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-4">
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/50 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                Local Mode Limitation
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-200 mt-1">
                Local folder mode is only available when running on your local device. It requires a paid VM to work on prod and is not functional in this deployment.
              </p>
            </div>
          </div>
        </div>
        
        <Card className="w-full">
        <CardHeader>
          <CardTitle>Connect to ChromaDB</CardTitle>
          <CardDescription>
            Choose your connection method
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={mode === "server" ? "default" : "outline"}
              onClick={() => setMode("server")}
              className="w-full"
              disabled={status === "checking"}
            >
              <Server className="mr-2 h-4 w-4" />
              Server
            </Button>
            <Button
              variant={mode === "local" ? "default" : "outline"}
              onClick={() => setMode("local")}
              className="w-full"
              disabled={status === "checking"}
            >
              <Folder className="mr-2 h-4 w-4" />
              Local Folder
            </Button>
          </div>

          {mode === "server" ? (
            <>
              <div className="space-y-2">
                <label htmlFor="url" className="text-sm font-medium">
                  Server URL
                </label>
                <Input
                  id="url"
                  type="text"
                  placeholder="http://localhost:8000"
                  value={localUrl}
                  onChange={(e) => setLocalUrl(e.target.value)}
                  disabled={status === "checking"}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="apiKey" className="text-sm font-medium">
                  API Key <span className="text-muted-foreground">(optional)</span>
                </label>
                <Input
                  id="apiKey"
                  type="password"
                  placeholder="Leave empty if not required"
                  value={localApiKey}
                  onChange={(e) => setLocalApiKey(e.target.value)}
                  disabled={status === "checking"}
                />
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <label htmlFor="folderPath" className="text-sm font-medium">
                ChromaDB Folder Path
              </label>
              <div className="flex gap-2">
                <Input
                  id="folderPath"
                  type="text"
                  placeholder="/path/to/chromadb/folder"
                  value={localFolder}
                  onChange={(e) => {
                    setLocalFolder(e.target.value)
                    setHasUserSelectedFolder(true)
                  }}
                  disabled={status === "checking" || isPickingFolder}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePickFolder}
                  disabled={status === "checking" || isPickingFolder}
                >
                  {isPickingFolder ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FolderOpen className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                {typeof window !== "undefined" && "showDirectoryPicker" in window
                  ? "Click the folder icon to browse, or enter the path manually"
                  : "Enter the full path to your local ChromaDB database folder"}
              </p>
            </div>
          )}

          <Button
            onClick={handleTest}
            disabled={
              status === "checking" ||
              (mode === "server" && !localUrl.trim()) ||
              (mode === "local" && !localFolder.trim())
            }
            className="w-full"
          >
            {status === "checking" ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Testing Connection...
              </>
            ) : (
              "Connect to ChromaDB"
            )}
          </Button>

          {status !== "idle" && (
            <div className="rounded-lg border p-3">
              {status === "checking" && (
                <div className="flex items-center gap-2 text-sm">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                  <span>Checking connection...</span>
                </div>
              )}

              {status === "connected" && (
                <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Connected successfully!</span>
                </div>
              )}

              {status === "error" && (
                <div className="flex items-start gap-2 text-sm text-red-600 dark:text-red-400">
                  <XCircle className="h-4 w-4 mt-0.5" />
                  <div className="flex-1">
                    <div className="font-medium">Connection failed</div>
                    {errorMessage && (
                      <div className="text-xs mt-1 text-muted-foreground">
                        {errorMessage}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  )
}


