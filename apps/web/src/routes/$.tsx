import { createFileRoute } from "@tanstack/react-router"
import type { ReactElement } from "react"
import { NotFoundPage } from "~/components/errors/not-found-page.tsx"

// Splat catch-all: any unmatched URL 404s here, with the offending path named.
const SplatNotFound = (): ReactElement => {
  const { _splat } = Route.useParams()
  return <NotFoundPage path={_splat} />
}

export const Route = createFileRoute("/$")({ component: SplatNotFound })
