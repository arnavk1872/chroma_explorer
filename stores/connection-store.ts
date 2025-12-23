import { create } from "zustand"
import { persist } from "zustand/middleware"

type ConnectionStatus = "idle" | "checking" | "connected" | "error"
type ConnectionMode = "server" | "local"

interface ConnectionState {
  mode: ConnectionMode
  url: string
  apiKey: string | null
  localFolderPath: string | null
  status: ConnectionStatus
  errorMessage: string | null
  setConnectionConfig: (url: string, apiKey?: string | null) => void
  setLocalFolderConfig: (folderPath: string) => void
  setMode: (mode: ConnectionMode) => void
  testConnection: () => Promise<void>
  disconnect: () => void
}

export const useConnectionStore = create<ConnectionState>()(
  persist(
    (set, get) => ({
      mode: "server",
      url: process.env.NEXT_PUBLIC_CHROMA_BASE_URL || "http://localhost:8000",
      apiKey: null,
      localFolderPath: null,
      status: "idle",
      errorMessage: null,

        setConnectionConfig: (url: string, apiKey?: string | null) => {
          set({ 
            mode: "server",
            url, 
            apiKey: apiKey ?? null, 
            status: "idle", 
            errorMessage: null 
          })
          if (typeof window !== "undefined") {
            sessionStorage.removeItem("chroma-connection-token")
          }
        },

        setLocalFolderConfig: (folderPath: string) => {
          set({
            mode: "local",
            localFolderPath: folderPath,
            status: "idle",
            errorMessage: null,
          })
          if (typeof window !== "undefined") {
            sessionStorage.removeItem("chroma-connection-token")
          }
        },

        setMode: (mode: ConnectionMode) => {
          set({ mode, status: "idle", errorMessage: null })
          if (typeof window !== "undefined") {
            sessionStorage.removeItem("chroma-connection-token")
          }
        },

        testConnection: async () => {
          const { mode, url, localFolderPath } = get()
          
          set({ status: "checking", errorMessage: null })

          try {
            if (mode === "server") {
              if (!url || url.trim() === "") {
                set({
                  status: "error",
                  errorMessage: "URL is required",
                })
                return
              }

              const response = await fetch("/api/chroma/status")

              if (!response.ok) {
                const data = await response.json().catch(() => ({}))
                set({
                  status: "error",
                  errorMessage: data.message || `Server returned ${response.status}`,
                })
                return
              }

              const data = await response.json()
              if (data.ok) {
                set({ status: "connected", errorMessage: null })
                if (typeof window !== "undefined") {
                  sessionStorage.setItem("chroma-connection-token", "connected")
                }
              } else {
                set({
                  status: "error",
                  errorMessage: data.message || "Connection failed",
                })
              }
            } else {
              // Local folder mode
              if (!localFolderPath || localFolderPath.trim() === "") {
                set({
                  status: "error",
                  errorMessage: "Folder path is required",
                })
                return
              }

              const response = await fetch("/api/chroma/local/status", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ folderPath: localFolderPath }),
              })

              if (!response.ok) {
                const data = await response.json().catch(() => ({}))
                set({
                  status: "error",
                  errorMessage: data.message || `Failed to connect: ${response.status}`,
                })
                return
              }

              const data = await response.json()
              if (data.status === "connected") {
                set({ status: "connected", errorMessage: null })
                if (typeof window !== "undefined") {
                  sessionStorage.setItem("chroma-connection-token", "connected")
                }
              } else {
                set({
                  status: "error",
                  errorMessage: data.message || "Failed to connect to local folder",
                })
              }
            }
          } catch (error) {
            set({
              status: "error",
              errorMessage:
                error instanceof Error
                  ? error.message
                  : `Failed to connect to ${mode === "server" ? "ChromaDB server" : "local folder"}`,
            })
          }
        },

        disconnect: () => {
          if (typeof window !== "undefined") {
            sessionStorage.removeItem("chroma-connection-token")
          }
          set({ 
            status: "idle", 
            errorMessage: null 
          })
        },
      }),
    {
      name: "chroma-connection-storage",
      partialize: (state) => ({
        mode: state.mode,
        url: state.url,
        apiKey: state.apiKey,
        localFolderPath: state.localFolderPath,
      }),
    }
  )
)


