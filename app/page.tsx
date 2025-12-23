"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, Database, Upload, Search, Settings, BarChart3, Shield, Zap } from "lucide-react"

const features = [
  {
    title: "Connect",
    description: "Point to a Chroma server or a local folder, then sync collections.",
    icon: Shield,
  },
  {
    title: "Ingest",
    description: "Upload JSON/CSV/TXT with auto-embeddings and chunking for long docs.",
    icon: Upload,
  },
  {
    title: "Search",
    description: "Hybrid filters plus vector search with your chosen OpenAI model.",
    icon: Search,
  },
  {
    title: "Manage",
    description: "Edit documents/metadata, delete items, and monitor counts per collection.",
    icon: Database,
  },
  {
    title: "Visualize",
    description: "Project embeddings via PCA/UMAP-style reductions to inspect clusters.",
    icon: BarChart3,
  },
  {
    title: "Tune",
    description: "Configure embedding model, API key, and connection in Settings.",
    icon: Settings,
  },
]

const steps = [
  "Click Connect (top right) and pick server or local folder.",
  "Set OpenAI key + embedding model in Settings.",
  "Create or load a collection, then upload data.",
  "Search, filter, and edit items; export or visualize embeddings.",
]

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold uppercase tracking-wide text-primary">Chroma Explorer</div>
              <div className="text-sm text-muted-foreground">Manage, search, and visualize your vectors</div>
            </div>
          </div>
          <Link href="/connect">
            <Button>Connect</Button>
          </Link>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-10">
        <section className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <div className="space-y-3">
              <h1 className="text-4xl font-bold leading-tight tracking-tight">Your control center for ChromaDB</h1>
              <p className="text-lg text-muted-foreground">
                Connect to a remote Chroma instance or a local folder, ingest data with automatic embeddings,
                and explore collections with search, filters, and visualizations.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/connect">
                <Button size="lg">Connect</Button>
              </Link>
              <Link href="/docs">
                <Button variant="outline" size="lg">View docs</Button>
              </Link>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="text-sm font-semibold text-primary">Flow</div>
              <div className="mt-3 grid gap-3">
                {steps.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 text-primary" />
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>What you get</CardTitle>
              <CardDescription>All core operations in one place.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              {features.map((feature) => (
                <div key={feature.title} className="flex gap-3">
                  <div className="mt-1 h-[40px] rounded-lg bg-muted p-2 text-primary">
                    <feature.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-semibold">{feature.title}</div>
                    <div className="text-sm text-muted-foreground">{feature.description}</div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>

        <section className="rounded-xl border bg-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold">Supported inputs</h2>
              <p className="text-sm text-muted-foreground">JSON array, CSV, or TXT files with auto-chunking.</p>
            </div>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">JSON</CardTitle>
                <CardDescription className="text-sm">Array of objects with id, document, metadata.</CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">CSV</CardTitle>
                <CardDescription className="text-sm">Columns: id, document, metadata (JSON string).</CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">TXT</CardTitle>
                <CardDescription className="text-sm">Whole file as one doc; long text auto-chunked.</CardDescription>
              </CardHeader>
            </Card>
          </div>
        </section>
      </div>
    </main>
  )
}
