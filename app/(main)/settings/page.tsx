"use client"

import { useState, useEffect } from "react"
import { useConnectionStore } from "@/stores/connection-store"
import { useSettingsStore, EMBEDDING_MODELS } from "@/stores/settings-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"

export default function SettingsPage() {
  const { url, apiKey, setConnectionConfig, testConnection, status } = useConnectionStore()
  const { openaiApiKey, embeddingModel, setOpenaiApiKey, setEmbeddingModel } = useSettingsStore()
  const [localUrl, setLocalUrl] = useState(url)
  const [localApiKey, setLocalApiKey] = useState(apiKey || "")
  const [localOpenaiApiKey, setLocalOpenaiApiKey] = useState(openaiApiKey || "")
  const [localEmbeddingModel, setLocalEmbeddingModel] = useState(embeddingModel)

  useEffect(() => {
    setLocalUrl(url)
    setLocalApiKey(apiKey || "")
    setLocalOpenaiApiKey(openaiApiKey || "")
    setLocalEmbeddingModel(embeddingModel)
  }, [url, apiKey, openaiApiKey, embeddingModel])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your ChromaDB connection</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Connection</CardTitle>
          <CardDescription>Configure your ChromaDB server connection</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="url" className="text-sm font-medium">
              Server URL
            </label>
            <Input
              id="url"
              type="text"
              value={localUrl}
              onChange={(e) => setLocalUrl(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="apiKey" className="text-sm font-medium">
              API Key <span className="text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="apiKey"
              type="password"
              value={localApiKey}
              onChange={(e) => setLocalApiKey(e.target.value)}
            />
          </div>
          <Button
            onClick={async () => {
              setConnectionConfig(localUrl, localApiKey || null)
              await testConnection()
              if (status === "connected") {
                toast.success("Connection saved and tested successfully")
              }
            }}
          >
            Save & Test Connection
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>OpenAI Configuration</CardTitle>
          <CardDescription>
            Configure OpenAI API key and embedding model for text-to-embedding conversion
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="openaiApiKey">OpenAI API Key</Label>
            <Input
              id="openaiApiKey"
              type="password"
              placeholder="sk-..."
              value={localOpenaiApiKey}
              onChange={(e) => setLocalOpenaiApiKey(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Your API key is stored locally and never sent to our servers
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="embeddingModel">Embedding Model</Label>
            <Select value={localEmbeddingModel} onValueChange={setLocalEmbeddingModel}>
              <SelectTrigger id="embeddingModel">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EMBEDDING_MODELS.map((model) => (
                  <SelectItem key={model.value} value={model.value}>
                    {model.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Model used to generate embeddings from text queries
            </p>
          </div>
          <Button
            onClick={() => {
              setOpenaiApiKey(localOpenaiApiKey || null)
              setEmbeddingModel(localEmbeddingModel)
              toast.success("OpenAI settings saved")
            }}
          >
            Save OpenAI Settings
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

