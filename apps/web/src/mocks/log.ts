export type LogLevel = "debug" | "info" | "warn" | "error"

/** Structured logging for the mock API (seed runs, scenario switches, decode failures). */
export const mockApiLog = (level: LogLevel, message: string): void => {
  logWriters[level](JSON.stringify({ level, env: deploymentEnv(), timestamp: new Date().toISOString(), service: "mock-api", message }))
}

const logWriters: Record<LogLevel, (line: string) => void> = {
  debug: console.log,
  info: console.log,
  warn: console.warn,
  error: console.error,
}

// globalThis lookup so this stays type-safe in every host (browser worker, vitest node, Playwright node).
const deploymentEnv = (): string => {
  const host = globalThis as { process?: { env?: Record<string, string | undefined> } }
  return host.process?.env?.ENV ?? "dev"
}
