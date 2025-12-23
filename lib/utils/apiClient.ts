import { useConnectionStore } from "@/stores/connection-store"

export function getConnectionInfo() {
  const state = useConnectionStore.getState()
  return {
    mode: state.mode,
    url: state.url,
    apiKey: state.apiKey,
    localFolderPath: state.localFolderPath,
  }
}

export async function fetchWithConnection(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const connectionInfo = getConnectionInfo()
  const isFormData = options.body instanceof FormData
  
  let url: string
  let body: any = {}
  
  if (options.body) {
    try {
      body = typeof options.body === "string" ? JSON.parse(options.body) : options.body
    } catch {
      body = {}
    }
  }
  
  if (connectionInfo.mode === "local") {
    url = `/api/chroma/local${endpoint}`
    if (options.method === "GET" || !options.method) {
      const separator = endpoint.includes("?") ? "&" : "?"
      url = `${url}${separator}folderPath=${encodeURIComponent(connectionInfo.localFolderPath || "")}`
    } else {
      body.folderPath = connectionInfo.localFolderPath
    }
  } else {
    url = `/api/chroma${endpoint}`
    if ((options.method === "GET" || !options.method) && !endpoint.includes("?")) {
      url = `${url}?folderPath=`
      if (connectionInfo.apiKey) {
        url = `${url}&apiKey=${encodeURIComponent(connectionInfo.apiKey)}`
      }
    } else if (connectionInfo.apiKey && !isFormData) {
      body.apiKey = connectionInfo.apiKey
    }
  }
  
  const updatedOptions: RequestInit = {
    ...options,
    body: options.method === "GET" || !options.method 
      ? undefined 
      : isFormData 
        ? options.body 
        : JSON.stringify(body),
    headers: isFormData
      ? {
          ...options.headers,
          ...(connectionInfo.apiKey ? { "X-Chroma-API-Key": connectionInfo.apiKey } : {}),
        }
      : {
          "Content-Type": "application/json",
          ...(connectionInfo.apiKey ? { "X-Chroma-API-Key": connectionInfo.apiKey } : {}),
          ...options.headers,
        },
  }
  
  return fetch(url, updatedOptions)
}

