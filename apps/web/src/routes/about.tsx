import { createFileRoute } from "@tanstack/react-router"
import type { ReactElement } from "react"
import { useTranslation } from "react-i18next"
import i18n from "~/i18n/index.ts"

const AboutPage = (): ReactElement => {
  const { t } = useTranslation("legal")
  return (
    <div className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold">{t(($) => $.about.title)}</h1>
      <p>{t(($) => $.about.intro)}</p>
      <p>{t(($) => $.about.body)}</p>
    </div>
  )
}

// The namespace loads in the loader, not in the component: translations are ready
// before render (auth → data → render is structural), so no Suspense flash.
export const Route = createFileRoute("/about")({
  loader: async () => i18n.loadNamespaces("legal"),
  component: AboutPage,
})
