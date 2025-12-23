import { exec } from "child_process"
import { promisify } from "util"
import path from "path"
import fs from "fs"
import { tmpdir } from "os"

const execAsync = promisify(exec)

const SCRIPTS_DIR = path.join(process.cwd(), "scripts", "local")

export interface PythonScriptResult<T> {
  success: true
  data: T
}

export interface PythonScriptError {
  success: false
  error: string
}

export type PythonScriptResponse<T> = PythonScriptResult<T> | PythonScriptError

export async function runPythonScript<T>(
  scriptName: string,
  args: string[],
  stdin?: string
): Promise<PythonScriptResponse<T>> {
  try {
    const scriptPath = path.join(SCRIPTS_DIR, scriptName)
    const venvPython = path.join(process.cwd(), "venv", "bin", "python3")
    const pythonCmd = process.env.PYTHON_PATH || (fs.existsSync(venvPython) ? venvPython : "python3")
    
    let tempFile: string | null = null
    const finalArgs = [...args]
    
    if (stdin) {
      tempFile = path.join(tmpdir(), `chroma_stdin_${Date.now()}.json`)
      fs.writeFileSync(tempFile, stdin)
      finalArgs.push(tempFile)
    }
    
    const command = `${pythonCmd} "${scriptPath}" ${finalArgs.map((a) => `"${a}"`).join(" ")}`
    
    let stdout = ""
    let stderr = ""
    
    try {
      const result = await execAsync(command, {
        maxBuffer: 10 * 1024 * 1024,
      })
      stdout = result.stdout || ""
      stderr = result.stderr || ""
    } catch (execError: any) {
      stdout = execError.stdout || ""
      stderr = execError.stderr || execError.message || ""
    }
    
    if (tempFile && fs.existsSync(tempFile)) {
      try {
        fs.unlinkSync(tempFile)
      } catch {
      }
    }

    if (stderr && !stdout) {
      return {
        success: false,
        error: stderr,
      }
    }

    const output = stdout.trim()
    
    if (!output && stderr) {
      return {
        success: false,
        error: stderr,
      }
    }
    
    try {
      const parsed = JSON.parse(output)
      if (parsed.error) {
        return {
          success: false,
          error: parsed.message || parsed.error,
        }
      }
    } catch {
    }

    try {
      const data = JSON.parse(output)
      return {
        success: true,
        data,
      }
    } catch {
      if (output) {
        return {
          success: true,
          data: output as T,
        }
      }
      return {
        success: false,
        error: stderr || "No output from Python script",
      }
    }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unknown error running Python script",
    }
  }
}

