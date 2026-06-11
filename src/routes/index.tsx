import { createFileRoute } from "@tanstack/react-router"
import type { ReactElement } from "react"
import { env } from "~/config/env.ts"

// Placeholder proving env validation + the router rail; real pages land in later stories.
const IndexPage = (): ReactElement => (
  <main className="mx-auto max-w-xl p-8">
    <h1 className="text-2xl font-semibold text-brand">{env.VITE_APP_NAME}</h1>
    <p className="mt-2 text-sm">Foundation scaffold is up: Vite 8 · React 19 · TypeScript 6 · Tailwind v4 · Effect Schema.</p>
  </main>
)

export const Route = createFileRoute("/")({ component: IndexPage })
