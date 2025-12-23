import { create } from "zustand"
import { persist } from "zustand/middleware"

interface SettingsState {
  openaiApiKey: string | null
  embeddingModel: string
  setOpenaiApiKey: (key: string | null) => void
  setEmbeddingModel: (model: string) => void
}

const DEFAULT_EMBEDDING_MODEL = "text-embedding-3-small"

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      openaiApiKey: null,
      embeddingModel: DEFAULT_EMBEDDING_MODEL,
      setOpenaiApiKey: (key) => set({ openaiApiKey: key }),
      setEmbeddingModel: (model) => set({ embeddingModel: model }),
    }),
    {
      name: "chroma-settings-storage",
    }
  )
)

export const EMBEDDING_MODELS = [
  { value: "text-embedding-3-small", label: "text-embedding-3-small (512 dim)", dimensions: 512 },
  { value: "text-embedding-3-large", label: "text-embedding-3-large (3072 dim)", dimensions: 3072 },
  { value: "text-embedding-ada-002", label: "text-embedding-ada-002 (1536 dim)", dimensions: 1536 },
]

