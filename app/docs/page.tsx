"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowRight, Database, Upload, Search, ShieldCheck, RefreshCcw } from "lucide-react"

const flow = [
  { title: "Connect", desc: "Open Connect and choose server or local folder. Local uses PersistentClient; remote uses the Chroma v2 HTTP API." },
  { title: "Configure", desc: "Set OpenAI API key and embedding model in Settings. This is required for uploads and text-to-vector search." },
  { title: "Create or pick a collection", desc: "Use Collections or Dashboard to create; or select an existing one to inspect items and metadata keys." },
  { title: "Upload", desc: "Upload JSON/CSV/TXT. Embeddings are generated via /api/openai/embeddings; long docs are chunked with chunk metadata." },
  { title: "Explore", desc: "Search by text or vector, filter by metadata, edit documents/metadata inline, delete items, and see counts." },
  { title: "Visualize", desc: "View embeddings reduced to 2D to spot clusters or outliers." },
]

const tips = [
  "For text search without providing a vector, ensure OpenAI key/model are set.",
  "Use metadata filters to scope searches when collections are large.",
  "If you switch connection mode, the UI keeps the same behaviors for upload, search, and edits.",
  "Chunk metadata includes chunk and chunk_total so you can reassemble documents if needed.",
]

export default function DocsPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="border-b">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
          <div className="space-y-1">
            <div className="text-sm font-semibold text-primary">Documentation</div>
            <h1 className="text-3xl font-bold">Chroma Explorer</h1>
            <p className="text-sm text-muted-foreground">Connect, ingest, search, and visualize—same flow for local and remote.</p>
          </div>
          <div className="flex gap-3">
            <Link href="/connect">
              <Button>Connect</Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>Why</CardTitle>
              <CardDescription>Operate Chroma without scripts; parity between folder mode and server.</CardDescription>
            </div>
            <Badge variant="secondary" className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" />
              Unified local/remote behavior
            </Badge>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg border p-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Database className="h-4 w-4 text-primary" />
                Collections
              </div>
              <p className="mt-2 text-sm text-muted-foreground">Create, list, inspect counts/metadata in one pane.</p>
            </div>
            <div className="rounded-lg border p-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Upload className="h-4 w-4 text-primary" />
                Ingest
              </div>
              <p className="mt-2 text-sm text-muted-foreground">Upload JSON/CSV/TXT, auto-embed, chunk long docs, attach metadata.</p>
            </div>
            <div className="rounded-lg border p-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Search className="h-4 w-4 text-primary" />
                Search
              </div>
              <p className="mt-2 text-sm text-muted-foreground">Vector/text search with metadata filters and pagination.</p>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Capabilities</CardTitle>
              <CardDescription>What you can do end-to-end.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <div className="rounded-lg border p-3">
                <div className="font-semibold text-foreground">Connect & configure</div>
                <p>Server URL or local folder; set OpenAI key + embedding model; identical behavior in both modes.</p>
              </div>
              <div className="rounded-lg border p-3">
                <div className="font-semibold text-foreground">Ingest & embed</div>
                <p>JSON/CSV/TXT accepted. Long docs auto-chunked (~12k chars). Metadata flattened; complex values stringified.</p>
              </div>
              <div className="rounded-lg border p-3">
                <div className="font-semibold text-foreground">Search & filter</div>
                <p>Vector or text queries; text auto-embeds when a model is set; metadata filters narrow results.</p>
              </div>
              <div className="rounded-lg border p-3">
                <div className="font-semibold text-foreground">Edit & visualize</div>
                <p>Edit documents/metadata, delete items, see counts, and project embeddings to spot clusters/outliers.</p>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Data formats</CardTitle>
              <CardDescription>Accepted inputs and handling.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <div className="rounded-lg border p-3">
                <div className="text-sm font-semibold">JSON</div>
                <p className="text-sm text-muted-foreground mt-1">Array of objects: id, document, optional metadata.</p>
              </div>
              <div className="rounded-lg border p-3">
                <div className="text-sm font-semibold">CSV</div>
                <p className="text-sm text-muted-foreground mt-1">Columns: id, document, metadata (JSON string).</p>
              </div>
              <div className="rounded-lg border p-3">
                <div className="text-sm font-semibold">TXT</div>
                <p className="text-sm text-muted-foreground mt-1">Whole file is one document; long text auto-chunked (~12k chars).</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>How to use it</CardTitle>
            <CardDescription>Step-by-step from connect to explore.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {flow.map((item) => (
              <div key={item.title} className="flex gap-3 rounded-lg border p-3">
                <div className="mt-1 text-primary">
                  <RefreshCcw className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-semibold">{item.title}</div>
                  <div className="text-sm text-muted-foreground">{item.desc}</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tips</CardTitle>
            <CardDescription>Quick guidance for smoother use.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
              {tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

