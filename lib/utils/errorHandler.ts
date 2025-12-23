export function extractErrorMessage(error: unknown): string {
  if (typeof error === "string") {
    return error
  }

  if (error instanceof Error) {
    return error.message
  }

  if (error && typeof error === "object") {
    const errorObj = error as Record<string, unknown>
    
    if (errorObj.error) {
      const errorValue = errorObj.error
      if (typeof errorValue === "string") {
        return errorValue
      }
      if (errorValue && typeof errorValue === "object") {
        if ("message" in errorValue && typeof errorValue.message === "string") {
          return errorValue.message
        }
        if ("error" in errorValue && typeof errorValue.error === "string") {
          return errorValue.error
        }
        try {
          return JSON.stringify(errorValue)
        } catch {
          return String(errorValue)
        }
      }
      return String(errorValue)
    }

    if (errorObj.message && typeof errorObj.message === "string") {
      return errorObj.message
    }

    if (errorObj.msg && typeof errorObj.msg === "string") {
      return errorObj.msg
    }

    try {
      const jsonString = JSON.stringify(errorObj)
      if (jsonString.length < 200) {
        return jsonString
      }
      return "An error occurred"
    } catch {
      return "An error occurred"
    }
  }

  return "An unknown error occurred"
}

export async function extractErrorFromResponse(response: Response): Promise<string> {
  try {
    const contentType = response.headers.get("content-type")
    if (contentType && contentType.includes("application/json")) {
      const errorData = await response.json()
      return extractErrorMessage(errorData)
    } else {
      const text = await response.text()
      if (text) {
        try {
          const parsed = JSON.parse(text)
          return extractErrorMessage(parsed)
        } catch {
          return text || `HTTP ${response.status}: ${response.statusText}`
        }
      }
      return `HTTP ${response.status}: ${response.statusText}`
    }
  } catch {
    return `HTTP ${response.status}: ${response.statusText}`
  }
}

